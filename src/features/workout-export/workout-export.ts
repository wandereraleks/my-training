import { zipSync, strToU8 } from 'fflate';

import { db } from '../../db/database';

import type { UUID } from '../../entities/base';

import {
  ActualSetStatus,
  WorkoutExerciseStatus,
} from '../../entities/workout/types';

import {
  getWorkoutReadTables,
  readWorkoutDetails,
} from '../../db/repositories/workout-read';

import {
  BLOCK_TYPE_LABELS,
} from '../template-blocks/block.config';

export interface WorkoutExportRow {
  date: string;
  exerciseCount: number;
  completionPercent: number;
  blockType: string;
  exerciseName: string;
  side: string;
  reps: number | null;
  weightKg: number | null;
}

export interface WorkoutExportPeriod {
  from?: string;
  to?: string;
}

export async function readWorkoutExportRows(
  userId: UUID,
  period: WorkoutExportPeriod = {},
): Promise<WorkoutExportRow[]> {
  if (
    period.from &&
    period.to &&
    period.from > period.to
  ) {
    throw new Error(
      'Дата начала должна быть не позже даты окончания.',
    );
  }

  return db.transaction(
    'r',
    getWorkoutReadTables(),
    async () => {
      const workouts = await db.workouts
        .where('ownerId')
        .equals(userId)
        .toArray();

      const selected = workouts
        .filter(workout =>
          (!period.from ||
            workout.workoutDate >= period.from) &&
          (!period.to ||
            workout.workoutDate <= period.to),
        )
        .sort((a, b) =>
          a.workoutDate.localeCompare(b.workoutDate) ||
          (a.startedAt ?? '').localeCompare(b.startedAt ?? ''),
        );

      const rows: WorkoutExportRow[] = [];

      for (const workout of selected) {
        const details = await readWorkoutDetails(workout);

        const performed = details.blocks.flatMap(
          ({ block, exercises }) =>
            exercises
              .filter(({ exercise, actualSets }) =>
                exercise.status !==
                  WorkoutExerciseStatus.REPLACED &&
                exercise.status !==
                  WorkoutExerciseStatus.EXCLUDED &&
                actualSets.some(
                  set => set.status === ActualSetStatus.COMPLETED,
                ),
              )
              .map(exercise => ({
                block,
                ...exercise,
              })),
        );

        for (const item of performed) {
          for (const set of item.actualSets) {
            if (
              set.status !== ActualSetStatus.COMPLETED
            ) continue;

            rows.push({
              date: workout.workoutDate,
              exerciseCount: performed.length,
              completionPercent:
                details.progress.completionPercent,
              blockType:
                BLOCK_TYPE_LABELS[item.block.blockType],
              exerciseName:
                item.exercise.exerciseSnapshot.name,
              side:
                set.side === 'LEFT'
                  ? 'Левая'
                  : set.side === 'RIGHT'
                    ? 'Правая'
                    : '',
              reps: set.actualReps,
              weightKg: set.actualWeightKg,
            });
          }
        }
      }

      return rows;
    },
  );
}

function escapeXml(value: string): string {
  return Array.from(value)
    .filter(character => {
      const code = character.codePointAt(0) ?? 0;

      return (
        code === 9 ||
        code === 10 ||
        code === 13 ||
        (code >= 32 && code <= 0xd7ff) ||
        (code >= 0xe000 && code <= 0xfffd) ||
        (code >= 0x10000 && code <= 0x10ffff)
      );
    })
    .join('')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function textCell(
  ref: string,
  value: string,
  style = 0,
): string {
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function numberCell(
  ref: string,
  value: number | null,
  style = 0,
): string {
  if (value === null || !Number.isFinite(value)) {
    return `<c r="${ref}" s="${style}"/>`;
  }

  return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
}

function excelDate(value: string): number {
  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error(`Некорректная дата тренировки: ${value}`);
  }

  return date.getTime() / 86400000 + 25569;
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const MAIN_NS =
  'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

const REL_NS =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const PACKAGE_REL_NS =
  'http://schemas.openxmlformats.org/package/2006/relationships';

export function createWorkoutExcel(
  rows: WorkoutExportRow[],
): Blob {
  if (rows.length === 0) {
    throw new Error('Нет выполненных подходов для выгрузки.');
  }

  if (rows.length > 1048575) {
    throw new Error('Слишком много строк. Уменьши период выгрузки.');
  }

  const headers = [
    'Дата',
    'Количество упражнений',
    'Выполнение плана',
    'Тип блока',
    'Упражнение',
    'Сторона',
    'Повторения',
    'Вес, кг',
  ];

  const columns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  const headerRow = `<row r="1">${headers
    .map((header, index) =>
      textCell(`${columns[index]}1`, header, 3),
    )
    .join('')}</row>`;

  const dataRows = rows.map((row, index) => {
    const n = index + 2;

    return `<row r="${n}">${
      numberCell(`A${n}`, excelDate(row.date), 1)
    }${
      numberCell(`B${n}`, row.exerciseCount)
    }${
      numberCell(`C${n}`, row.completionPercent / 100, 2)
    }${
      textCell(`D${n}`, row.blockType)
    }${
      textCell(`E${n}`, row.exerciseName)
    }${
      textCell(`F${n}`, row.side)
    }${
      numberCell(`G${n}`, row.reps)
    }${
      numberCell(`H${n}`, row.weightKg)
    }</row>`;
  }).join('');

  const lastRow = rows.length + 1;

  const sheet = `${XML}
<worksheet xmlns="${MAIN_NS}">
  <dimension ref="A1:H${lastRow}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2"
        activePane="bottomLeft" state="frozen"/>
      <selection pane="bottomLeft"
        activeCell="A2" sqref="A2"/>
    </sheetView>
  </sheetViews>
  <cols>
    <col min="1" max="1" width="14" customWidth="1"/>
    <col min="2" max="2" width="27" customWidth="1"/>
    <col min="3" max="3" width="23" customWidth="1"/>
    <col min="4" max="4" width="26" customWidth="1"/>
    <col min="5" max="5" width="55" customWidth="1"/>
    <col min="6" max="6" width="14" customWidth="1"/>
    <col min="7" max="8" width="15" customWidth="1"/>
  </cols>
  <sheetData>${headerRow}${dataRows}</sheetData>
  <autoFilter ref="A1:H${lastRow}"/>
</worksheet>`;

  const styles = `${XML}
<styleSheet xmlns="${MAIN_NS}">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="dd.mm.yyyy"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font>
      <b/><sz val="11"/>
      <color rgb="FFFFFFFF"/>
      <name val="Calibri"/>
    </font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill>
      <patternFill patternType="solid">
        <fgColor rgb="FF15803D"/>
        <bgColor indexed="64"/>
      </patternFill>
    </fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0"
      xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="9" fontId="0" fillId="0" borderId="0"
      xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0"
      xfId="0" applyFont="1" applyFill="1"/>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

  const files: Record<string, string> = {
    '[Content_Types].xml': `${XML}
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml"
    ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml"
    ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml"
    ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,

    '_rels/.rels': `${XML}
<Relationships xmlns="${PACKAGE_REL_NS}">
  <Relationship Id="rId1"
    Type="${REL_NS}/officeDocument"
    Target="xl/workbook.xml"/>
</Relationships>`,

    'xl/workbook.xml': `${XML}
<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">
  <bookViews><workbookView/></bookViews>
  <sheets>
    <sheet name="Тренировки" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`,

    'xl/_rels/workbook.xml.rels': `${XML}
<Relationships xmlns="${PACKAGE_REL_NS}">
  <Relationship Id="rId1"
    Type="${REL_NS}/worksheet"
    Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2"
    Type="${REL_NS}/styles"
    Target="styles.xml"/>
</Relationships>`,

    'xl/worksheets/sheet1.xml': sheet,
    'xl/styles.xml': styles,
  };

  const zipped = zipSync(
    Object.fromEntries(
      Object.entries(files).map(
        ([name, content]) => [name, strToU8(content)],
      ),
    ),
    { level: 6 },
  );

  return new Blob(
    [new Uint8Array(zipped).buffer],
    {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
  );
}

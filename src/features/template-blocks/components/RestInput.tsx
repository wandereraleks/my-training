
interface Props {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}

export default function RestInput({
  label,
  value,
  onChange,
}: Props) {
  return (
    <label className="template-editor-field">
      <span>{label}</span>

      <input
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        value={value ?? ''}
        placeholder="По умолчанию"
        onChange={event => {
          if (event.target.validity.badInput) {
            return;
          }

          const raw = event.target.value;

          if (raw === '') {
            onChange(null);
            return;
          }

          const number = Number(raw);

          if (
            Number.isSafeInteger(number) &&
            number >= 0
          ) {
            onChange(number);
          }
        }}
      />

      <small className="template-editor-hint">
        Пустое поле — по умолчанию. 0 — без отдыха.
      </small>
    </label>
  );
}


import {
  useId,
  useState,
  type ReactNode,
} from 'react';

import {
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface FormSectionProps {
  title: string;
  icon?: ReactNode;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export default function FormSection({
  title,
  icon,
  summary,
  defaultOpen = false,
  children,
}: FormSectionProps) {
  const [isOpen, setIsOpen] =
    useState(defaultOpen);

  const contentId = useId();

  return (
    <section className="exercise-form-section">
      <button
        type="button"
        className="form-section-header"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() =>
          setIsOpen((previous) => !previous)
        }
      >
        {icon}

        <span className="form-section-title">
          {title}

          {summary && (
            <small>{summary}</small>
          )}
        </span>

        {isOpen
          ? <ChevronUp size={20} />
          : <ChevronDown size={20} />
        }
      </button>

      <div
        id={contentId}
        className="form-section-content"
        hidden={!isOpen}
      >
        {children}
      </div>
    </section>
  );
}

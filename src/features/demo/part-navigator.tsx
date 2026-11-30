import { useId, useRef } from "react";
import { List, X } from "lucide-react";
import { lessonTwoViews, lessonTwoParts } from "./lesson-two-exercises";

type Props = {
  lessonTitle: string;
  currentIndex: number;
  isAnswered: (id: string) => boolean;
  showMissing: boolean;
  onNavigate: (index: number, target?: string) => void;
};

export function PartNavigator({ lessonTitle, currentIndex, isAnswered, showMissing, onNavigate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function navigate(index: number, target?: string) {
    dialog.current?.close();
    onNavigate(index, target);
  }

  return (
    <div className="ed-task-navigation">
      <button type="button" className="ed-task-navigation-toggle" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        <List size={15} aria-hidden="true" /> <span>Questions</span>
      </button>
      <dialog ref={dialog} className="ed-task-drawer" aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left) event.currentTarget.close();
          }
        }}>
        <header className="ed-task-drawer-header">
          <h2 id={titleId}>{lessonTitle}</h2>
          <button type="button" aria-label="Close question navigator" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <p className="ed-task-drawer-key">Blue: answered. Red: still required.</p>
        {lessonTwoParts.map(part => (
          <section key={part.id} className="ed-task-drawer-group">
            <h3>{part.title}</h3>
            {lessonTwoViews.map((view, index) => view.partId === part.id && (
              <div className="ed-task-drawer-part" data-current={index === currentIndex} key={view.id}>
                {view.questionRange && (
                  <button type="button" className="ed-task-drawer-question"
                    aria-current={index === currentIndex ? "step" : undefined} onClick={() => navigate(index)}>
                    {view.questionRange}{view.taskTitle && " · " + view.taskTitle}
                  </button>
                )}
                <div className="ed-task-drawer-quizzes">
                  {view.questionGroups.map((ids) => {
                    const label = view.source === "writing" ? "Response" : ids[0].replace(/^\D+/, "");
                    const answered = ids.every(isAnswered);
                    return (
                      <button type="button" key={ids[0]} className="ed-task-drawer-quiz"
                        data-answered={answered}
                        data-missing={showMissing && !answered}
                        aria-label={part.title + ", " + label + (answered ? ", answered" : ", unanswered")}
                        onClick={() => navigate(index, ids.find(id => !isAnswered(id)) ?? ids[0])}>{label}</button>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        ))}
      </dialog>
    </div>
  );
}

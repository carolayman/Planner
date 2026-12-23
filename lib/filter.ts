import type { Task, TaskStatus } from './types';

type Options = { tab: TaskStatus; onlyImportant: boolean; query: string };

/** Top-level tasks to show, plus the parents to open so a matching subtask isn't hidden. */
export function filterTasks(own: Task[], descendants: (id: string) => Task[], { tab, onlyImportant, query }: Options) {
  const q = query.trim().toLowerCase();
  const matches = (t: Task) => (!onlyImportant || t.priority === 'important') && (!q || t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q));
  const filtering = onlyImportant || q !== '';
  return {
    filtering,
    visible: own.filter(t => t.parentId === null && t.status === tab && (matches(t) || descendants(t.id).some(matches))),
    forceOpen: new Set(filtering ? own.filter(t => descendants(t.id).some(matches)).map(t => t.id) : []),
  };
}

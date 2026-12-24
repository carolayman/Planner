import type { Task, TaskStatus } from './types';

type Options = { tab: TaskStatus; onlyImportant: boolean; query: string };

/**
 * Every task and subtask counts. `count` is how many match; `visible` are the top-level
 * tasks to draw so that each match can be reached under its parent.
 */
export function filterTasks(own: Task[], descendants: (id: string) => Task[], { tab, onlyImportant, query }: Options) {
  const q = query.trim().toLowerCase();
  const matches = (t: Task) => t.status === tab && (!onlyImportant || t.priority === 'important') && (!q || t.title.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q));
  const filtering = onlyImportant || q !== '';
  return {
    filtering,
    count: own.filter(matches).length,
    visible: own.filter(t => t.parentId === null && (matches(t) || descendants(t.id).some(matches))),
    forceOpen: new Set(filtering || tab === 'done' ? own.filter(t => descendants(t.id).some(matches)).map(t => t.id) : []),
  };
}

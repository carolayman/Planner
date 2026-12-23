export type TaskStatus = 'pending' | 'done';
export type TaskPriority = 'normal' | 'important';
export type Task = { id:string; categoryId:string; parentId:string|null; title:string; notes:string; status:TaskStatus; priority:TaskPriority; deadline:string|null; sortOrder:number; createdAt:string; updatedAt:string; syncStatus:'local'|'synced'|'pending'; };
export type Category = { id:string; name:string; slug:string; icon:string; sortOrder:number; };

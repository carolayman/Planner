import Dexie, { type Table } from 'dexie';
import type { Category, Task } from './types';
export type Tombstone = { id: string; table: 'tasks' | 'categories'; deletedAt: string };
class AppDatabase extends Dexie {
 categories!: Table<Category,string>; tasks!: Table<Task,string>; meta!: Table<{key:string;value:string},string>; tombstones!: Table<Tombstone,string>;
 constructor(){ super('we-still-have-time'); this.version(1).stores({categories:'id,slug,sortOrder',tasks:'id,categoryId,parentId,status,priority,deadline,sortOrder,syncStatus',meta:'key'}); this.version(2).stores({categories:'id,slug,sortOrder',tasks:'id,categoryId,parentId,status,priority,deadline,sortOrder,syncStatus',meta:'key',tombstones:'id,table,deletedAt'}); }
}
export const db = new AppDatabase();

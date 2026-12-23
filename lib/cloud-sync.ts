/* eslint-disable @typescript-eslint/no-explicit-any -- untyped Supabase rows */
import type { SupabaseClient } from '@supabase/supabase-js';
import { db } from './db';
import type { Category, Task } from './types';

const categoryToRow = (c: Category, userId: string) => ({ id:c.id, user_id:userId, name:c.name, slug:c.slug, icon:c.icon, sort_order:c.sortOrder });
const taskToRow = (t: Task, userId: string) => ({ id:t.id, user_id:userId, category_id:t.categoryId, parent_id:t.parentId, title:t.title, notes:t.notes, status:t.status, priority:t.priority, deadline:t.deadline, sort_order:t.sortOrder, created_at:t.createdAt, updated_at:t.updatedAt });
const rowToCategory = (r:any):Category => ({id:r.id,name:r.name,slug:r.slug,icon:r.icon,sortOrder:r.sort_order});
const rowToTask = (r:any):Task => ({id:r.id,categoryId:r.category_id,parentId:r.parent_id,title:r.title,notes:r.notes||'',status:r.status,priority:r.priority,deadline:r.deadline,sortOrder:r.sort_order,createdAt:r.created_at,updatedAt:r.updated_at,syncStatus:'synced'});

/** Merge local-first data with this account's cloud data. Newer updated_at wins. */
export async function syncAccount(client: SupabaseClient, userId: string) {
  if (!navigator.onLine) throw new Error('You are offline. Changes are saved on this device and will sync when you reconnect.');
  const [localCats, localTasks, tombstones] = await Promise.all([db.categories.toArray(), db.tasks.toArray(), db.tombstones.toArray()]);
  const previousAccount = await db.meta.get('cloudUserId');
  if (previousAccount?.value && previousAccount.value !== userId) {
    throw new Error('This device was previously synced with a different account. Sign in with the original account to avoid mixing private task lists.');
  }
  const [catResult, taskResult] = await Promise.all([
    client.from('categories').select('*').eq('user_id',userId),
    client.from('tasks').select('*').eq('user_id',userId)
  ]);
  if (catResult.error) throw catResult.error;
  if (taskResult.error) throw taskResult.error;
  const cloudCats=(catResult.data||[]) as any[]; const cloudTasks=(taskResult.data||[]) as any[];
  // A fresh install on a second device must download the existing account data,
  // not upload a second copy of the starter seed with newly generated IDs.
  if (!previousAccount && cloudCats.length > 0) {
    await db.transaction('rw',db.categories,db.tasks,db.tombstones,db.meta,async()=>{
      await db.tasks.clear(); await db.categories.clear(); await db.tombstones.clear();
      await db.categories.bulkPut(cloudCats.map(rowToCategory));
      await db.tasks.bulkPut(cloudTasks.map(rowToTask));
      await db.meta.put({key:'cloudUserId',value:userId});
    });
    return { uploadedCategories:0, uploadedTasks:0, downloadedCategories:cloudCats.length, downloadedTasks:cloudTasks.length };
  }
  const catMap=new Map(cloudCats.map(r=>[r.id,r]));
  const taskMap=new Map(cloudTasks.map(r=>[r.id,r]));
  const catsToUpload:Category[]=[]; const tasksToUpload:Task[]=[];
  for(const c of localCats){ const cloud=catMap.get(c.id);
    if(!cloud) catsToUpload.push(c);
    else if(c.name!==cloud.name || c.slug!==cloud.slug || c.icon!==cloud.icon || c.sortOrder!==cloud.sort_order) catsToUpload.push(c);
  }
  for(const t of localTasks){ const cloud=taskMap.get(t.id); if(!cloud) tasksToUpload.push(t); else if(new Date(t.updatedAt).getTime()>=new Date(cloud.updated_at).getTime()) tasksToUpload.push(t); }
  // Upload parent categories before tasks to satisfy foreign keys.
  if(catsToUpload.length){ const {error}=await client.from('categories').upsert(catsToUpload.map(c=>categoryToRow(c,userId))); if(error) throw error; }
  if(tasksToUpload.length){ const {error}=await client.from('tasks').upsert(tasksToUpload.map(t=>taskToRow(t,userId))); if(error) throw error; }
  // Apply locally queued deletions only after the account is authenticated.
  for(const tomb of tombstones){ const table=tomb.table; const {error}=await client.from(table).delete().eq('id',tomb.id).eq('user_id',userId); if(error) throw error; await db.tombstones.delete(tomb.id); }
  // Pull records that are newer in the cloud or missing locally.
  const freshCats=(catResult.data||[]).map(rowToCategory); const deletedIds=new Set(tombstones.filter(t=>t.table==='tasks').map(t=>t.id));
  const freshTasks=(taskResult.data||[]).filter((r:any)=>!deletedIds.has(r.id)).map(rowToTask);
  await db.transaction('rw',db.categories,db.tasks,async()=>{
    for(const c of freshCats){ const local=await db.categories.get(c.id); if(!local) await db.categories.put(c); }
    for(const t of freshTasks){ const local=await db.tasks.get(t.id); if(!local || new Date(t.updatedAt).getTime()>new Date(local.updatedAt).getTime()) await db.tasks.put(t); }
    await db.tasks.where('syncStatus').equals('local').modify({syncStatus:'synced'});
    await db.tasks.where('syncStatus').equals('pending').modify({syncStatus:'synced'});
  });
  await db.meta.put({key:'cloudUserId',value:userId});
  return { uploadedCategories:catsToUpload.length, uploadedTasks:tasksToUpload.length, downloadedCategories:freshCats.length, downloadedTasks:freshTasks.length };
}

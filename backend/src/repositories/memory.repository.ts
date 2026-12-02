import type { DatabaseState } from "../types.js";
import type { HotelRepository } from "./repository.js";
export class InMemoryHotelRepository implements HotelRepository {
 private state:DatabaseState; private lock:Promise<unknown>=Promise.resolve();
 constructor(seed:DatabaseState){this.state=structuredClone(seed)}
 async readState(){return structuredClone(this.state)}
 async writeState(next:DatabaseState){this.state=structuredClone(next)}
 async transaction<T>(work:(state:DatabaseState)=>T|Promise<T>):Promise<T>{
  let release!:()=>void; const previous=this.lock; this.lock=new Promise<void>(r=>release=r); await previous;
  try { const draft=structuredClone(this.state); const result=await work(draft); this.state=draft; return structuredClone(result) } finally { release() }
 }
}
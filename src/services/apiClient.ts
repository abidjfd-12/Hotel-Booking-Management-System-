export class ApiError extends Error{constructor(public status:number,public code:string,message:string){super(message);this.name='ApiError'}}
const base=(import.meta.env.VITE_API_BASE_URL||'http://localhost:4000/api').replace(/\/$/,'');let access:string|null=null,refresh:string|null=null,refreshing:Promise<boolean>|null=null;
export const tokens={set(a:string,r:string){access=a;refresh=r},clear(){access=null;refresh=null}};
async function renew(){if(!refresh)return false;if(refreshing)return refreshing;refreshing=(async()=>{try{const r=await fetch(base+'/auth/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken:refresh})});if(!r.ok)throw Error();const d=await r.json();tokens.set(d.accessToken,d.refreshToken);sessionStorage.setItem('stayflow.tokens',JSON.stringify({accessToken:d.accessToken,refreshToken:d.refreshToken}));return true}catch{tokens.clear();sessionStorage.removeItem('stayflow.tokens');sessionStorage.removeItem('stayflow.user');return false}finally{refreshing=null}})();return refreshing}
export async function api<T>(path:string,init:RequestInit&{retry?:boolean}={}):Promise<T>{const {retry=true,...opts}=init,method=(opts.method||'GET').toUpperCase(),headers=new Headers(opts.headers);if(!(opts.body instanceof FormData))headers.set('Content-Type','application/json');if(access)headers.set('Authorization','Bearer '+access);const send=()=>fetch(base+path,{...opts,headers});let res:Response;try{res=await send()}catch(e){if(opts.signal?.aborted)throw e;if(method!=='GET'||!retry)throw new ApiError(0,'NETWORK_ERROR','Cannot reach Stayflow API');await new Promise(r=>setTimeout(r,250));res=await send()}if(res.status===401&&refresh&&path!=='/auth/refresh'&&await renew()){headers.set('Authorization','Bearer '+access);res=await send()}if(!res.ok){let d:any={};try{d=await res.json()}catch{}throw new ApiError(res.status,d.code||'HTTP_ERROR',d.error||res.statusText)}if(res.status===204)return undefined as T;return res.json() as Promise<T>}

export async function apiBlob(path:string,init:RequestInit&{retry?:boolean}={}):Promise<Blob>{
 const {retry=true,...opts}=init,method=(opts.method||'GET').toUpperCase(),headers=new Headers(opts.headers);
 if(!(opts.body instanceof FormData))headers.set('Content-Type','application/json');
 if(access)headers.set('Authorization','Bearer '+access);
 const send=()=>fetch(base+path,{...opts,headers});
 let res:Response;
 try{res=await send()}catch(e){if(opts.signal?.aborted)throw e;if(method!=='GET'||!retry)throw new ApiError(0,'NETWORK_ERROR','Cannot reach Stayflow API');await new Promise(r=>setTimeout(r,250));res=await send()}
 if(res.status===401&&refresh&&path!=='/auth/refresh'&&await renew()){headers.set('Authorization','Bearer '+access);res=await send()}
 if(!res.ok){let d:any={};try{d=await res.json()}catch{}throw new ApiError(res.status,d.code||'HTTP_ERROR',d.error||res.statusText)}
 return res.blob();
}

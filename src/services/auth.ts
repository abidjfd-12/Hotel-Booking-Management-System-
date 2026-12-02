import {api,tokens} from './apiClient';
export interface User{id:string;name:string;email:string;role:'Super Admin'|'Manager'|'Receptionist'|'Accountant'|'Guest'}
type Session={accessToken:string;refreshToken:string;user:User};
function saveSession(d:Session){tokens.set(d.accessToken,d.refreshToken);sessionStorage.setItem('stayflow.tokens',JSON.stringify({accessToken:d.accessToken,refreshToken:d.refreshToken}));sessionStorage.setItem('stayflow.user',JSON.stringify(d.user));return d.user}
export async function login(email:string,password:string){const d=await api<Session>('/auth/login',{method:'POST',body:JSON.stringify({email,password}),retry:false});return saveSession(d)}
export async function signupGuest(input:{name:string;email:string;password:string;phone:string;cnic?:string}){const d=await api<Session>('/auth/signup',{method:'POST',body:JSON.stringify(input),retry:false});return saveSession(d)}
export function restore(){try{const t=JSON.parse(sessionStorage.getItem('stayflow.tokens')||'null'),u=JSON.parse(sessionStorage.getItem('stayflow.user')||'null');if(t&&u){tokens.set(t.accessToken,t.refreshToken);return u as User}}catch{}return null}
export async function logout(){try{await api<void>('/auth/logout',{method:'POST',retry:false})}finally{tokens.clear();sessionStorage.removeItem('stayflow.tokens');sessionStorage.removeItem('stayflow.user')}}

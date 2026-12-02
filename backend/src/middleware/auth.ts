import type {Request,Response,NextFunction} from "express";
import jwt from "jsonwebtoken";
import {env} from "../config/env.js";
import type {Role} from "../types.js";
import {AppError} from "../utils/errors.js";
declare global { namespace Express { interface Request { user?:{id:string;role:Role;email:string;guestId?:string} } } }
export function authenticate(req:Request,_res:Response,next:NextFunction){const h=req.headers.authorization;if(!h?.startsWith("Bearer "))return next(new AppError(401,"Authentication required"));try{const p=jwt.verify(h.slice(7),env.JWT_ACCESS_SECRET) as jwt.JwtPayload;req.user={id:String(p.sub),role:p.role as Role,email:String(p.email),guestId:p.guestId?String(p.guestId):undefined};next()}catch{next(new AppError(401,"Invalid or expired access token"))}}
const permissions:Record<Role,string[]>={"Super Admin":["*"],Manager:["*"],Receptionist:["rooms:read","rooms:write","bookings:*","guests:*","availability:read","checkin:*","checkout:*","services:read","dashboard:read"],Accountant:["payments:*","invoices:*","reports:read","dashboard:read"],Guest:["guest:self","bookings:self","payments:self"]};
export function permit(permission:string){return(req:Request,_res:Response,next:NextFunction)=>{const grants=permissions[req.user?.role??"Guest"]??[];if(!grants.includes("*")&&!grants.includes(permission)&&!grants.includes(permission.split(":")[0]+":*"))return next(new AppError(403,"Role cannot perform "+permission));next()}}
export const roles=(...allowed:Role[])=>(req:Request,_res:Response,next:NextFunction)=>allowed.includes(req.user?.role as Role)?next():next(new AppError(403,"Role not allowed"));
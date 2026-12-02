import type {Request,Response} from "express";import {z} from "zod";import {HotelService} from "../services/hotel.service.js";import {badRequest,notFound} from "../utils/errors.js";
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/);const money=z.number().positive();
export class ApiController{
 constructor(private svc:HotelService){}
 auth=async(req:Request,res:Response)=>res.json(await this.svc.login(z.object({email:z.string().email(),password:z.string().min(8)}).parse(req.body).email,req.body.password));
 signup=async(req:Request,res:Response)=>res.status(201).json(await this.svc.signup(z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(8),phone:z.string().min(7),cnic:z.string().optional()}).parse(req.body)));
 refresh=async(req:Request,res:Response)=>res.json(await this.svc.refresh(z.object({refreshToken:z.string()}).parse(req.body).refreshToken));
 logout=async(req:Request,res:Response)=>{await this.svc.logout(req.user!.id);res.status(204).end()};
 list=(resource:any)=>(req:Request,res:Response)=>this.svc.list(resource,req.query).then(data=>res.json(data));
 createGuest=async(req:Request,res:Response)=>res.status(201).json(await this.svc.createGuest(req.body,req.user!.id));
 availability=async(req:Request,res:Response)=>{const q=z.object({checkIn:date,checkOut:date,guests:z.coerce.number().int().positive().default(1),categoryId:z.string().optional()}).parse(req.query);res.json({data:await this.svc.availability(q.checkIn,q.checkOut,q.guests,q.categoryId)})};
 createBooking=async(req:Request,res:Response)=>res.status(201).json(await this.svc.createBooking(z.object({guestId:z.string(),roomIds:z.array(z.string()).min(1).optional(),roomId:z.string().optional(),checkIn:date,checkOut:date,adults:z.number().int().positive().default(1),children:z.number().int().nonnegative().default(0),source:z.string().optional(),promoCode:z.string().optional(),groupId:z.string().optional()}).refine(x=>x.roomIds?.length||x.roomId,{message:"roomId or roomIds required"}).parse(req.body),req.user!.id));
 status=async(req:Request,res:Response)=>res.json(await this.svc.changeStatus(req.params.id,z.object({status:z.enum(["Confirmed","Checked-in","Checked-out","Cancelled","No-show"]),note:z.string().optional()}).parse(req.body).status,req.user!.id,req.body.note));
 payment=async(req:Request,res:Response)=>res.status(201).json(await this.svc.addPayment(req.params.id,z.object({amount:money,type:z.enum(["advance","partial","full","deposit","refund"]),method:z.enum(["cash","card","bank","jazzcash","easypaisa"])}).parse(req.body),req.user!.id));
 extra=async(req:Request,res:Response)=>res.json(await this.svc.addExtra(req.params.id,z.object({serviceId:z.string(),quantity:z.number().int().positive()}).parse(req.body).serviceId,req.body.quantity,req.user!.id));
 checkIn=async(req:Request,res:Response)=>res.json(await this.svc.checkIn(req.params.id,req.user!.id,req.body?.earlyCheckIn===true));
 checkOut=async(req:Request,res:Response)=>res.json(await this.svc.checkOut(req.params.id,req.user!.id,req.body?.lateCheckout===true));
 dashboard=async(_req:Request,res:Response)=>res.json(await this.svc.dashboard());
 housekeeping=async(req:Request,res:Response)=>res.json(await this.svc.housekeeping(req.params.id,z.object({status:z.enum(["Ready","Cleaning","Maintenance"])}).parse(req.body).status,req.user!.id));
 settings=async(req:Request,res:Response)=>res.json(await this.svc.settings(req.body,req.user!.id));
 report=async(req:Request,res:Response)=>{const q=z.object({from:date,to:date}).parse(req.query);if(q.from>q.to)throw badRequest("from must be before to");res.json(await this.svc.report(q.from,q.to))};
 csv=async(req:Request,res:Response)=>{const q=z.object({from:date,to:date}).parse(req.query),s=await this.svc.rawState(),rows=s.bookings.filter(b=>b.createdAt.slice(0,10)>=q.from&&b.createdAt.slice(0,10)<=q.to);const esc=(v:unknown)=>'"'+String(v??"").replaceAll('"','""')+'"';const csv=["reference,guest,status,checkIn,checkOut,total,paid,balance",...rows.map(b=>[b.reference,s.guests.find(g=>g.id===b.guestId)?.name,b.status,b.checkIn,b.checkOut,b.total,b.paid,b.total-b.paid].map(esc).join(","))].join(String.fromCharCode(10));res.type("text/csv").attachment("stayflow-report.csv").send(csv)};
 invoice=async(req:Request,res:Response)=>res.json(await this.svc.createInvoice(req.params.id));
}
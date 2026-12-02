import {app,hotelService} from "./app.js";import {env} from "./config/env.js";import cron from "node-cron";
const server=app.listen(env.PORT,()=>console.log("STAYFLOW API listening on :"+env.PORT));
cron.schedule("* * * * *",async()=>{try{const count=await hotelService.autoCancel();if(count)console.log("Auto-cancelled "+count+" expired bookings")}catch(e){console.error("Auto-cancel job failed",e)}});
const shutdown=()=>server.close(()=>process.exit(0));process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
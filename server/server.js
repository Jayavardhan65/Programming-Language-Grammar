import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createHmac, randomUUID } from 'node:crypto';

const required=['MONGODB_URI','JWT_SECRET','IP_HASH_SECRET','ADMIN_EMAIL','ADMIN_PASSWORD'];
const missingConfig=required.filter(key=>!process.env[key]);
if(missingConfig.length) console.warn('Analytics API awaiting configuration:',missingConfig.join(', '));
const app=express();
const PORT=process.env.PORT||10000;
const allowed=(process.env.ALLOWED_ORIGINS||'https://programming-language-grammar.onrender.com').split(',').map(s=>s.trim());
app.use(helmet({contentSecurityPolicy:false}));
app.use(cors({origin:(origin,cb)=>!origin||allowed.includes(origin)?cb(null,true):cb(new Error('Origin not allowed'))}));
app.use(express.json({limit:'20kb'}));
app.use('/api/',rateLimit({windowMs:60_000,limit:120,standardHeaders:true,legacyHeaders:false}));

const eventSchema=new mongoose.Schema({
  eventId:{type:String,required:true,unique:true}, visitorId:{type:String,index:true,required:true},
  ipHash:{type:String,index:true,required:true}, page:{type:String,required:true},
  event:{type:String,default:'page_view'}, referrer:{type:String,default:''},
  userAgent:{type:String,default:''}, browser:{type:String,default:'Unknown'},
  os:{type:String,default:'Unknown'}, device:{type:String,default:'Unknown'},
  language:{type:String,default:''}, screen:{type:String,default:''},
  path:{type:String,default:''}, createdAt:{type:Date,default:Date.now,index:true,expires:60*60*24*90}
},{versionKey:false});
const Event=mongoose.model('AnalyticsEvent',eventSchema);
const adminSchema=new mongoose.Schema({email:{type:String,unique:true},passwordHash:String},{versionKey:false});
const Admin=mongoose.model('AnalyticsAdmin',adminSchema);
const authLimit=rateLimit({windowMs:15*60_000,limit:8,standardHeaders:true,legacyHeaders:false});
const safe=(v,max=300)=>typeof v==='string'?v.slice(0,max):'';
function classify(ua=''){
 const browser=/Edg\//.test(ua)?'Edge':/Chrome\//.test(ua)?'Chrome':/Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'Other';
 const os=/Windows/.test(ua)?'Windows':/Android/.test(ua)?'Android':/iPhone|iPad|iOS/.test(ua)?'iOS':/Mac OS/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'Other';
 const device=/Mobile|Android|iPhone/.test(ua)?'Mobile':/iPad|Tablet/.test(ua)?'Tablet':'Desktop';
 return {browser,os,device};
}
function ipDigest(req){
 const forwarded=req.headers['x-forwarded-for'];
 const ip=(typeof forwarded==='string'?forwarded.split(',')[0].trim():req.socket.remoteAddress)||'unknown';
 return createHmac('sha256',process.env.IP_HASH_SECRET).update(ip).digest('hex');
}
function requireAuth(req,res,next){
 const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 try{req.admin=jwt.verify(token,process.env.JWT_SECRET);next();}
 catch{return res.status(401).json({error:'Authentication required'});}
}
app.get('/health',(_,res)=>res.json({ok:true,service:'grammar-lab-analytics',configured:missingConfig.length===0}));
app.use('/api', (req,res,next)=>missingConfig.length?res.status(503).json({error:'Analytics API is awaiting administrator configuration'}):next());
app.post('/api/track',async(req,res)=>{
 try{
  const b=req.body||{},visitorId=safe(b.visitorId,80),page=safe(b.page,180),event=safe(b.event||'page_view',50);
  if(!visitorId||!page||!['page_view','session_start','simulator_run','grammar_edit','example_open'].includes(event))return res.status(400).json({error:'Invalid event'});
  const ua=safe(req.headers['user-agent']||'',500),device=classify(ua);
  await Event.create({eventId:randomUUID(),visitorId,ipHash:ipDigest(req),page,event,
   referrer:safe(b.referrer,500),userAgent:ua,...device,language:safe(b.language,40),
   screen:safe(b.screen,40),path:safe(b.path,240)});
  res.status(202).json({accepted:true});
 }catch(e){console.error('track error',e.message);res.status(500).json({error:'Could not record event'});}
});
app.post('/api/admin/login',authLimit,async(req,res)=>{
 const email=safe(req.body?.email,254).toLowerCase(),password=safe(req.body?.password,200);
 const expectedEmail=process.env.ADMIN_EMAIL.toLowerCase();
 const admin=await Admin.findOne({email:expectedEmail});
 const valid=email===expectedEmail&&!!admin&&await bcrypt.compare(password,admin.passwordHash);
 if(!valid)return res.status(401).json({error:'Invalid credentials'});
 const token=jwt.sign({sub:email,role:'admin'},process.env.JWT_SECRET,{expiresIn:'8h'});
 res.json({token,expiresIn:28800});
});
app.get('/api/admin/me',requireAuth,(req,res)=>res.json({email:req.admin.sub,role:req.admin.role}));
app.get('/api/admin/summary',requireAuth,async(req,res)=>{
 const days=Math.min(90,Math.max(1,Number(req.query.days)||7)),since=new Date(Date.now()-days*864e5);
 const [total,visitors,pageViews,topPages,devices,browsers,referrers,activity,ipRows]=await Promise.all([
  Event.countDocuments({createdAt:{$gte:since}}),
  Event.distinct('visitorId',{createdAt:{$gte:since}}),
  Event.countDocuments({event:'page_view',createdAt:{$gte:since}}),
  Event.aggregate([{$match:{createdAt:{$gte:since}}},{$group:{_id:'$page',views:{$sum:1}}},{$sort:{views:-1}},{$limit:12}]),
  Event.aggregate([{$match:{createdAt:{$gte:since}}},{$group:{_id:'$device',count:{$sum:1}}},{$sort:{count:-1}}]),
  Event.aggregate([{$match:{createdAt:{$gte:since}}},{$group:{_id:'$browser',count:{$sum:1}}},{$sort:{count:-1}}]),
  Event.aggregate([{$match:{createdAt:{$gte:since},referrer:{$ne:''}}},{$group:{_id:'$referrer',count:{$sum:1}}},{$sort:{count:-1}},{$limit:10}]),
  Event.find({createdAt:{$gte:since}}).sort({createdAt:-1}).limit(100).select('-_id event visitorId ipHash page referrer browser os device createdAt').lean(),
  Event.aggregate([{$match:{createdAt:{$gte:since}}},{$group:{_id:'$ipHash',events:{$sum:1},lastSeen:{$max:'$createdAt'},pages:{$addToSet:'$page'},visitorId:{$first:'$visitorId'},browser:{$last:'$browser'},os:{$last:'$os'},device:{$last:'$device'} }},{$sort:{lastSeen:-1}},{$limit:100}])
 ]);
 res.json({rangeDays:days,totals:{events:total,uniqueVisitors:visitors.length,pageViews},topPages,devices,browsers,referrers,activity,visitors:ipRows.map(v=>({visitorId:v.visitorId,ipFingerprint:v._id.slice(0,16),events:v.events,lastSeen:v.lastSeen,pages:v.pages,browser:v.browser,os:v.os,device:v.device}))});
});
app.get('/api/admin/export',requireAuth,async(req,res)=>{
 const since=new Date(Date.now()-Math.min(90,Math.max(1,Number(req.query.days)||7))*864e5);
 const rows=await Event.find({createdAt:{$gte:since}}).sort({createdAt:-1}).limit(10000).lean();
 const fields=['createdAt','event','visitorId','ipHash','page','referrer','browser','os','device'];
 const csv=[fields.join(','),...rows.map(r=>fields.map(k=>JSON.stringify(r[k]??'')).join(','))].join('\n');
 res.setHeader('Content-Type','text/csv');res.setHeader('Content-Disposition','attachment; filename="grammar-lab-analytics.csv"');res.send(csv);
});
app.use((err,req,res,next)=>{console.error(err.message);res.status(500).json({error:'Server error'});});
app.listen(PORT,async()=>{
 console.log('Analytics API listening on',PORT);
 if(missingConfig.length)return;
 try{
  await mongoose.connect(process.env.MONGODB_URI);
  const email=process.env.ADMIN_EMAIL.toLowerCase();
  await Admin.updateOne({email},{$set:{email,passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12)}},{upsert:true});
  console.log('MongoDB connected and admin account provisioned');
 }catch(e){console.error('MongoDB connection failed:',e.message);}
});

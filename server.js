
const express=require("express")
const session=require("express-session")
const multer=require("multer")
const {Low}=require("lowdb")
const {JSONFile}=require("lowdb/node")
const {v4:uuid}=require("uuid")

const adapter=new JSONFile("./data/db.json")
const db=new Low(adapter,{users:[],tickets:[]})

async function init(){
 await db.read()
 db.data ||= {users:[],tickets:[]}

 if(db.data.users.length===0){
   db.data.users.push({id:1,user:"admin",pass:"admin"})
   await db.write()
 }
}
init()

const upload=multer({dest:"uploads/"})
const app=express()

app.use(express.json())
app.use(express.urlencoded({extended:true}))
app.use(express.static("public"))
app.use("/uploads",express.static("uploads"))

app.use(session({
 secret:"ticket-secret",
 resave:false,
 saveUninitialized:true
}))

function auth(req,res,next){
 if(!req.session.user) return res.redirect("/login.html")
 next()
}

app.post("/api/login",(req,res)=>{
 const u=db.data.users.find(x=>x.user===req.body.user && x.pass===req.body.pass)
 if(!u) return res.status(401).send("login failed")
 req.session.user=u
 res.sendStatus(200)
})

app.post("/api/ticket",upload.single("image"),async(req,res)=>{
 await db.read()

 const ticket={
   id:uuid(),
   number:Math.floor(Math.random()*90000+10000),
   title:req.body.title,
   message:req.body.message,
   status:"Open",
   image:req.file?req.file.filename:null,
   created:new Date().toLocaleString()
 }

 db.data.tickets.push(ticket)
 await db.write()

 res.json(ticket)
})

app.get("/api/tickets",auth,async(req,res)=>{
 await db.read()
 res.json(db.data.tickets)
})

app.post("/api/status/:id",auth,async(req,res)=>{
 await db.read()

 const t=db.data.tickets.find(x=>x.id===req.params.id)
 if(!t) return res.sendStatus(404)

 t.status=req.body.status

 await db.write()

 res.sendStatus(200)
})

app.listen(3000,()=>{
 console.log("Server running http://localhost:3000")
})

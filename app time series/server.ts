import fs from "fs";
import http from "http";
import express from "express";
import {MongoClient, ObjectId}  from "mongodb";

// config
const connectionString:string = "mongodb://127.0.0.1:27017"
const DB_NAME = "bigData";
const COLLECTION = "bigData"
const HTTP_PORT = 3000
const app = express();

let sensors = [
	{ "sensorId": 5578, "type": "temperature" },
	{ "sensorId": 5579, "type": "temperature" },
	{ "sensorId": 5581, "type": "humidity" },
	{ "sensorId": 5582, "type": "humidity" },
	{ "sensorId": 5590, "type": "ph" },
]
// sensor 5578 sensore temperature tra 18 e 22, set-point 20  ogni 20 sec
// sensor 5579 sensore temperature tra 37 e 43, set-point 40  ogni 20 sec
// sensor 5581 sensore umidità tra 55 e 65,     set-point 60  ogni minuto
// sensor 5582 sensore umidità tra 75 e 85,     set-point 80  ogni minuto
// sensor 5590 sensore ph tra 7 e 8,           set-point 7.5  ogni giorno


// Avvio del server
const httpsServer = http.createServer(app);
httpsServer.listen(HTTP_PORT, function() {
    console.log("Server HTTP in ascolto sulla porta " + HTTP_PORT);
});


/* *********************** (Sezione 2) Middleware ********************* */
// 1. Request log
app.use("/", function(req, res, next) {
    console.log("** " + req.method + " ** : " + req.originalUrl);
    next();
});

// 2 - route risorse statiche
app.use("/", express.static('./static'));

// 3 - routes di lettura dei parametri post
app.use("/", express.json({ "limit": "10mb" }));
app.use("/", express.urlencoded({"extended": true, "limit": "10mb"}));

// 5 - log dei parametri 
app.use("/", function(req, res, next) {
    if (Object.keys(req.query).length > 0)
        console.log("        Parametri GET: ", req.query)
    if (Object.keys(req.body).length != 0)
        console.log("        Parametri BODY: ", req.body)
    next();
});



/* ********************* (Sezione 3) USER ROUTES  ************************** */
app.get('/api/getData', async function(req, res, next) {
    const client = new MongoClient(connectionString);
    await client.connect();	
	let collection = client.db(DB_NAME).collection(COLLECTION);
	let sensorId = parseInt(req.query.sensor as string)
	let rq = collection.find({"sensor.sensorId":sensorId})
			.sort({timestamp:-1})
			.limit(400)
			.toArray()
	rq.then(function(data:any) {          
		res.send(data);
	})
	rq.catch(function(err:any){
		res.status(500).send("Errore esecuzione query");
	})
	rq.finally(function(){
		client.close();
	})
});



/* ********************** (Sezione 4) DEFAULT ROUTE  ************************* */

// gestione degli errori
app.use(function(err:any, req:any, res:any, next:any) {
    console.log(err.stack); // stack completo    
});

// default route
app.use('/', function(req, res, next) {
    res.status(404)
    if (req.originalUrl.startsWith("/api/")) {
        res.send("Risorsa non trovata");
    }
	else res.send("./static/error.html");
});
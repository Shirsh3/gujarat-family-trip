package com.finance.companion

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

object FinanceApi {
 private const val BASE_URL="https://gujarat-family-trip.shirsh3.workers.dev"
 private const val COOKIE="finance_cookie"; private const val DEVICE_TOKEN="device_token"; private const val DEVICE_ID="device_id"
 fun hasSession(context:Context)=SecureStore.get(context,COOKIE)!=null
 fun hasDeviceToken(context:Context)=SecureStore.get(context,DEVICE_TOKEN)!=null
 private fun request(context:Context,path:String,method:String="GET",body:JSONObject?=null,bearer:String?=null):JSONObject{
  val c=URL(BASE_URL+path).openConnection() as HttpURLConnection;c.requestMethod=method;c.connectTimeout=15000;c.readTimeout=20000;c.useCaches=false;c.setRequestProperty("Accept","application/json");c.setRequestProperty("Content-Type","application/json")
  SecureStore.get(context,COOKIE)?.let{c.setRequestProperty("Cookie",it)};if(bearer!=null)c.setRequestProperty("Authorization","Bearer "+bearer)
  if(body!=null){c.doOutput=true;c.outputStream.use{it.write(body.toString().toByteArray(Charsets.UTF_8))}}
  try{c.getHeaderField("Set-Cookie")?.substringBefore(";")?.let{SecureStore.put(context,COOKIE,it)};val stream=if(c.responseCode in 200..299)c.inputStream else c.errorStream;val raw=stream?.bufferedReader()?.use{it.readText()}.orEmpty();val result=if(raw.isBlank())JSONObject()else JSONObject(raw);if(c.responseCode !in 200..299)throw IllegalStateException(result.optString("error","Request failed ("+c.responseCode+")."));return result}finally{c.disconnect()}
 }
 fun register(context:Context,email:String,displayName:String,password:String)=request(context,"/api/finance/auth/register","POST",JSONObject().put("email",email).put("displayName",displayName).put("password",password))
 fun login(context:Context,email:String,password:String)=request(context,"/api/finance/auth/login","POST",JSONObject().put("email",email).put("password",password))
 fun registerDevice(context:Context,deviceName:String=android.os.Build.MODEL):JSONObject{if(hasDeviceToken(context))return JSONObject().put("ok",true).put("alreadyPaired",true);val r=request(context,"/api/finance/devices/register","POST",JSONObject().put("deviceName",deviceName));SecureStore.put(context,DEVICE_TOKEN,r.getString("deviceToken"));SecureStore.put(context,DEVICE_ID,r.getString("deviceId"));return r}
 fun bootstrap(context:Context)=request(context,"/api/finance/bootstrap")
 fun syncSms(context:Context,events:List<ParsedSmsTransaction>):JSONObject{val token=SecureStore.get(context,DEVICE_TOKEN)?:throw IllegalStateException("Please sign in again to sync bank alerts.");var accepted=0;var duplicates=0;events.chunked(50).forEach{batch->val a=JSONArray();batch.forEach{e->a.put(JSONObject().put("amountPaise",e.amountPaise).put("direction",e.direction).put("accountLast4",e.accountLast4?:JSONObject.NULL).put("senderHint",e.senderHint).put("merchant",e.merchant?:"").put("occurredAtMillis",e.occurredAtMillis))};val r=request(context,"/api/finance/sms/ingest","POST",JSONObject().put("events",a),token);accepted+=r.optInt("accepted");duplicates+=r.optInt("duplicates")};return JSONObject().put("ok",true).put("accepted",accepted).put("duplicates",duplicates)}
 fun createAccount(context:Context,institution:String,name:String,type:String,openingBalancePaise:Long)=request(context,"/api/finance/accounts","POST",JSONObject().put("institution",institution).put("name",name).put("accountType",type).put("openingBalancePaise",openingBalancePaise))
 fun createTransaction(context:Context,accountId:Long,amountPaise:Long,type:String,date:String,merchant:String)=request(context,"/api/finance/transactions","POST",JSONObject().put("accountId",accountId).put("amountPaise",amountPaise).put("type",type).put("date",date).put("merchant",merchant).put("source","manual"))
 fun reviewSmsEvent(context:Context,eventId:Long,status:String,accountId:Long?=null,type:String?=null):JSONObject{
  val body=JSONObject().put("status",status)
  if(accountId!=null)body.put("accountId",accountId)
  if(type!=null)body.put("transactionType",type)
  return request(context,"/api/finance/sms/events/"+eventId+"/review","POST",body)
 }
 fun logout(context:Context){val id=SecureStore.get(context,DEVICE_ID);if(id!=null)try{request(context,"/api/finance/devices/"+id+"/revoke","POST",JSONObject())}catch(_:Exception){};try{request(context,"/api/finance/auth/logout","POST",JSONObject())}catch(_:Exception){};SecureStore.remove(context,COOKIE);SecureStore.remove(context,DEVICE_TOKEN);SecureStore.remove(context,DEVICE_ID)}
}
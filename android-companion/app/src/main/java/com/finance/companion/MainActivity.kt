package com.finance.companion

import android.app.Activity
import android.app.AlertDialog
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.*
import androidx.work.*
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.TimeUnit

class MainActivity : Activity() {
 private val green=Color.rgb(24,112,91); private val ink=Color.rgb(30,42,39); private val muted=Color.rgb(112,124,120); private val paper=Color.rgb(247,249,248)
 private lateinit var page:LinearLayout; private lateinit var status:TextView
 private var data=JSONObject(); private var tab="Home"
 private fun txt(s:String,n:Float=15f,c:Int=ink,b:Boolean=false)=TextView(this).apply{text=s;textSize=n;setTextColor(c);if(b)setTypeface(typeface,1)}
 private fun btn(s:String,fn:()->Unit,primary:Boolean=false)=TextView(this).apply{text=s;textSize=14f;gravity=Gravity.CENTER;setTextColor(if(primary)Color.WHITE else green);setBackgroundColor(if(primary)green else Color.TRANSPARENT);setPadding(16,14,16,14);setTypeface(typeface,1);setOnClickListener{fn()}}
 private fun input(h:String,t:Int=android.text.InputType.TYPE_CLASS_TEXT)=EditText(this).apply{hint=h;inputType=t;setSingleLine(true);textSize=15f}
 private fun money(p:Long)=java.text.NumberFormat.getCurrencyInstance(Locale("en","IN")).format(p/100.0)
 override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState);window.statusBarColor=paper;window.navigationBarColor=paper;window.decorView.systemUiVisibility=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;if(FinanceApi.hasSession(this))refresh() else auth()}
 private fun auth(){
  val root=LinearLayout(this).apply{orientation=1;setPadding(26,55,26,24);setBackgroundColor(paper)}
  root.addView(txt("₹ Finance Manager",28f,green,true));root.addView(txt("Your money, clearly.",22f,ink,true).apply{setPadding(0,28,0,5)});root.addView(txt("A simple place for your accounts, income and spending.",14f,muted))
  val name=input("Your name");val email=input("Email address",android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);val pass=input("Password",android.text.InputType.TYPE_CLASS_TEXT or android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD)
  root.addView(name);root.addView(email);root.addView(pass);status=txt("",13f,muted);root.addView(status)
  root.addView(btn("SIGN IN",{val e=email.text.toString().trim();val p=pass.text.toString();if(e.isBlank()||p.isBlank()){status.text="Enter your email and password.";return@btn};async("Signing in…"){FinanceApi.login(this@MainActivity,e,p);runOnUiThread{tab="Home";refresh()};try{FinanceApi.registerDevice(this@MainActivity);schedule()}catch(_:Exception){};"Welcome back"}},true))
  root.addView(btn("CREATE ACCOUNT",{val n=name.text.toString().trim();val e=email.text.toString().trim();val p=pass.text.toString();if(n.isBlank()||e.isBlank()||p.isBlank()){status.text="Enter your name, email and password.";return@btn};async("Creating account…"){FinanceApi.register(this@MainActivity,e,n,p);runOnUiThread{tab="Home";refresh()};try{FinanceApi.registerDevice(this@MainActivity);schedule()}catch(_:Exception){};"Account created"}}))
  setContentView(root)
 }
 private fun refresh(){async("Loading your accounts…"){data=FinanceApi.bootstrap(this@MainActivity);runOnUiThread{mainUI()};"Updated"}}
 private fun mainUI(){
  val root=LinearLayout(this).apply{orientation=1;setBackgroundColor(paper)}
  val scroll=ScrollView(this);page=LinearLayout(this).apply{orientation=1;setPadding(18,20,18,18)};scroll.addView(page)
  val head=LinearLayout(this).apply{orientation=0;gravity=Gravity.CENTER_VERTICAL};head.addView(txt("₹ Finance Manager",22f,green,true),LinearLayout.LayoutParams(0,-2,1f));head.addView(btn("↻",{refresh()}));page.addView(head)
  status=txt("",12f,muted);page.addView(status)
  when(tab){"Home"->home();"Transactions"->transactions();"Reports"->reports();else->more()}
  root.addView(scroll,LinearLayout.LayoutParams(-1,0,1f))
  val nav=LinearLayout(this).apply{orientation=0;setBackgroundColor(Color.WHITE);elevation=8f}
  listOf("Home","Transactions","Reports","More").forEach{nav.addView(btn(it,{tab=it;mainUI()},tab==it),LinearLayout.LayoutParams(0,58,1f))}
  root.addView(nav);setContentView(root)
 }
 private fun card()=LinearLayout(this).apply{orientation=1;setPadding(16,14,16,14);setBackgroundColor(Color.WHITE);elevation=2f;val lp=LinearLayout.LayoutParams(-1,-2);lp.setMargins(0,8,0,8);layoutParams=lp}
 private fun section(s:String){page.addView(txt(s,18f,ink,true).apply{setPadding(0,18,0,4)})}
 private fun home(){
  val a=data.optJSONArray("accounts");val tx=data.optJSONArray("transactions");var income=0L;var expense=0L;val month=SimpleDateFormat("yyyy-MM",Locale.US).format(Date())
  if(tx!=null)for(i in 0 until tx.length()){val t=tx.optJSONObject(i)?:continue;if(!t.optString("transaction_date").startsWith(month))continue;when(t.optString("transaction_type")){"income"->income+=t.optLong("amount_paise");"expense","card_purchase"->expense+=t.optLong("amount_paise")}}
  val balance=if(a==null)0L else (0 until a.length()).sumOf{idx->
   val account=a.optJSONObject(idx)?:return@sumOf 0L
   val id=account.optLong("id");val kind=account.optString("account_type")
   var amount=account.optLong("opening_balance_paise")
   if(tx!=null)for(j in 0 until tx.length()){val item=tx.optJSONObject(j)?:continue;if(item.optLong("account_id")!=id)continue;val value=item.optLong("amount_paise");when(item.optString("transaction_type")){
    "income","refund","transfer_in","card_refund","card_reload_in"->amount+=value
    "expense","transfer_out","card_payment","card_reload_out"->amount-=value
    "card_purchase"->if(kind=="credit_card"||kind=="overdraft")amount+=value
    "investment"->if(kind=="investment")amount+=value
   }}
   if(kind=="credit_card"||kind=="overdraft")-amount else amount
  }
  page.addView(card().apply{setBackgroundColor(green);addView(txt("TOTAL ACCOUNT BALANCE",12f,Color.WHITE));addView(txt(money(balance),29f,Color.WHITE,true).apply{setPadding(0,8,0,12)});val r=LinearLayout(this@MainActivity).apply{orientation=0};r.addView(LinearLayout(this@MainActivity).apply{orientation=1;addView(txt("INCOME THIS MONTH",11f,Color.WHITE));addView(txt(money(income),17f,Color.WHITE,true))},LinearLayout.LayoutParams(0,-2,1f));r.addView(LinearLayout(this@MainActivity).apply{orientation=1;addView(txt("SPENT THIS MONTH",11f,Color.WHITE));addView(txt(money(expense),17f,Color.WHITE,true))},LinearLayout.LayoutParams(0,-2,1f));addView(r)})
  val actions=LinearLayout(this).apply{orientation=0};actions.addView(btn("+ INCOME",{txnDialog("income")},true),LinearLayout.LayoutParams(0,-2,1f));actions.addView(btn("+ EXPENSE",{txnDialog("expense")},true),LinearLayout.LayoutParams(0,-2,1f));page.addView(actions)
  section("My accounts")
  if(a==null||a.length()==0)page.addView(card().apply{addView(txt("No accounts added",16f,ink,true));addView(txt("Add a bank account, card or cash wallet to get started.",13f,muted));addView(btn("ADD ACCOUNT",{accountDialog()},true))})
  else for(i in 0 until a.length()){val x=a.optJSONObject(i)?:continue;page.addView(card().apply{addView(txt(x.optString("institution"),12f,muted));addView(txt(x.optString("name"),16f,ink,true));addView(txt(x.optString("account_type").replace("_"," "),12f,muted))})}
  section("Recent transactions")
  if(tx==null||tx.length()==0)page.addView(card().apply{addView(txt("No transactions yet",15f,ink,true));addView(txt("Your money activity will appear here.",13f,muted))}) else for(i in 0 until minOf(8,tx.length()))row(tx.optJSONObject(i))
  page.addView(btn("VIEW ALL TRANSACTIONS",{tab="Transactions";mainUI()}))
 }
 private fun row(t:JSONObject?){if(t==null)return;val kind=t.optString("transaction_type");val positive=kind in listOf("income","refund","transfer_in");page.addView(card().apply{val r=LinearLayout(this@MainActivity).apply{orientation=0;gravity=Gravity.CENTER_VERTICAL};r.addView(LinearLayout(this@MainActivity).apply{orientation=1;addView(txt(t.optString("merchant").ifBlank{kind.replace("_"," ")},15f,ink,true));addView(txt(t.optString("transaction_date")+" · "+t.optString("account_name"),12f,muted))},LinearLayout.LayoutParams(0,-2,1f));r.addView(txt((if(positive)"+" else "−")+money(t.optLong("amount_paise")),15f,if(positive)green else ink,true));addView(r)})}
 private fun transactions(){page.addView(btn("+ ADD TRANSACTION",{txnDialog(null)},true));section("All transactions");val tx=data.optJSONArray("transactions");if(tx==null||tx.length()==0)page.addView(txt("No transactions recorded yet.",14f,muted))else for(i in 0 until tx.length())row(tx.optJSONObject(i))}
 private fun reports(){section("This month's summary");val tx=data.optJSONArray("transactions");var inc=0L;var exp=0L;var inv=0L;val m=SimpleDateFormat("yyyy-MM",Locale.US).format(Date());if(tx!=null)for(i in 0 until tx.length()){val t=tx.optJSONObject(i)?:continue;if(!t.optString("transaction_date").startsWith(m))continue;when(t.optString("transaction_type")){"income"->inc+=t.optLong("amount_paise");"expense","card_purchase"->exp+=t.optLong("amount_paise");"investment"->inv+=t.optLong("amount_paise")}};listOf("Income" to inc,"Expenses" to exp,"Investments" to inv).forEach{(k,v)->page.addView(card().apply{addView(txt(k,13f,muted));addView(txt(money(v),24f,ink,true))})}}
 private fun more(){section("Review bank alerts");reviewEvents();section("Settings");page.addView(card().apply{addView(txt("Bank transaction alerts",16f,ink,true));addView(txt("Optional. With your permission, Finance Manager checks notifications for bank transaction alerts. It parses them on your phone; raw notification text and OTPs are not uploaded. Detected transactions wait for your review.",13f,muted));addView(btn(if(hasAccess())"ACCESS ENABLED" else "ENABLE NOTIFICATION ACCESS",{permission()},true));addView(btn("SYNC DETECTED ALERTS",{sync()}))});page.addView(card().apply{addView(txt("Account",16f,ink,true));addView(btn("SIGN OUT",{async("Signing out…"){FinanceApi.logout(applicationContext);runOnUiThread{auth()};"Signed out"}}))})}
 private fun reviewEvents(){
  val events=data.optJSONArray("smsEvents");val pending=if(events==null)0 else events.length()
  if(pending==0){page.addView(card().apply{addView(txt("No alerts waiting for review",15f,ink,true));addView(txt("New bank notifications will appear here after sync.",13f,muted))});return}
  for(i in 0 until pending){val event=events.optJSONObject(i)?:continue
   page.addView(card().apply{
    addView(txt(money(event.optLong("amount_paise"))+" · "+event.optString("direction").uppercase(),17f,ink,true))
    addView(txt(event.optString("merchant").ifBlank{event.optString("sender_hint")},14f,muted))
    addView(txt(event.optString("transaction_date")+" · "+event.optString("status"),12f,muted))
    val actions=LinearLayout(this@MainActivity).apply{orientation=0}
    actions.addView(btn("CONFIRM",{reviewEventDialog(event)},true),LinearLayout.LayoutParams(0,-2,1f))
    actions.addView(btn("IGNORE",{async("Ignoring alert…"){FinanceApi.reviewSmsEvent(this@MainActivity,event.optLong("id"),"ignored");data=FinanceApi.bootstrap(this@MainActivity);runOnUiThread{mainUI()};"Alert ignored"}},false),LinearLayout.LayoutParams(0,-2,1f))
    addView(actions)
   })
  }
 }
 private fun reviewEventDialog(event:JSONObject){
  val accounts=data.optJSONArray("accounts")?:return
  if(accounts.length()==0){AlertDialog.Builder(this).setMessage("Add an account before confirming this alert.").setPositiveButton("Add account"){_,_->accountDialog()}.setNegativeButton("Cancel",null).show();return}
  val labels=(0 until accounts.length()).map{accounts.optJSONObject(it)?.let{x->x.optString("institution")+" · "+x.optString("name")}?: ""}
  val box=LinearLayout(this).apply{orientation=1;setPadding(20,8,20,0)}
  val account=Spinner(this@MainActivity).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,labels)}
  val kinds=arrayOf("expense","income","investment","transfer_in","transfer_out","refund","card_purchase","card_payment","card_refund","card_reload_in","card_reload_out")
  val default=if(event.optString("direction")=="debit")"expense" else "income"
  val type=Spinner(this@MainActivity).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,kinds);setSelection(kinds.indexOf(default))}
  box.addView(txt("Choose the account and transaction type.",14f,muted));box.addView(account);box.addView(type)
  AlertDialog.Builder(this@MainActivity).setTitle("Confirm bank alert").setView(box).setNegativeButton("Cancel",null).setPositiveButton("Add transaction"){_,_->
   val accountId=accounts.optJSONObject(account.selectedItemPosition)?.optLong("id")?:0L
   async("Confirming alert…"){FinanceApi.reviewSmsEvent(this@MainActivity,event.optLong("id"),"confirmed",accountId,type.selectedItem.toString());data=FinanceApi.bootstrap(this@MainActivity);runOnUiThread{mainUI()};"Transaction added"}
  }.show()
 }
 private fun hasAccess():Boolean{val s=Settings.Secure.getString(contentResolver,"enabled_notification_listeners").orEmpty();val c=ComponentName(this,TransactionNotificationListener::class.java).flattenToString();return s.split(":").any{it.equals(c,true)}}
 private fun permission(){if(hasAccess())return;AlertDialog.Builder(this).setTitle("Allow bank alert detection?").setMessage("Android will let Finance Manager see notification content from apps on this phone. We use it only to find bank transaction alerts and parse them on-device. Raw text, OTPs and unrelated notifications are not uploaded. You can revoke access anytime.").setNegativeButton("Not now",null).setPositiveButton("Continue"){_,_->startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))}.show()}
 private fun accountDialog(){val box=LinearLayout(this).apply{orientation=1;setPadding(20,8,20,0)};val bank=input("Bank or provider");val name=input("Account nickname");val bal=input("Opening balance ₹",android.text.InputType.TYPE_CLASS_NUMBER or android.text.InputType.TYPE_NUMBER_FLAG_DECIMAL);val kinds=arrayOf("savings","current","credit_card","overdraft","wallet","cash","investment");val type=Spinner(this@MainActivity).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,kinds)};box.addView(bank);box.addView(name);box.addView(type);box.addView(bal);AlertDialog.Builder(this@MainActivity).setTitle("Add account").setView(box).setNegativeButton("Cancel",null).setPositiveButton("Save"){_,_->val v=bal.text.toString().toBigDecimalOrNull()?:java.math.BigDecimal.ZERO;async("Saving…"){FinanceApi.createAccount(this@MainActivity,bank.text.toString(),name.text.toString(),type.selectedItem.toString(),v.movePointRight(2).toLong());data=FinanceApi.bootstrap(this@MainActivity);runOnUiThread{mainUI()};"Account saved"}}.show()}
 private fun txnDialog(default:String?){val a=data.optJSONArray("accounts");if(a==null||a.length()==0){AlertDialog.Builder(this).setMessage("Add an account first.").setPositiveButton("Add account"){_,_->accountDialog()}.setNegativeButton("Cancel",null).show();return};val box=LinearLayout(this).apply{orientation=1;setPadding(20,8,20,0)};val amount=input("Amount ₹",android.text.InputType.TYPE_CLASS_NUMBER or android.text.InputType.TYPE_NUMBER_FLAG_DECIMAL);val desc=input("Merchant or description");val date=input("Date YYYY-MM-DD").apply{setText(SimpleDateFormat("yyyy-MM-dd",Locale.US).format(Date()))};val kinds=if(default==null)arrayOf("expense","income","investment","transfer_in","transfer_out","card_purchase","card_payment","refund")else arrayOf(default);val type=Spinner(this@MainActivity).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,kinds)};val labels=(0 until a.length()).map{a.optJSONObject(it)?.let{x->x.optString("institution")+" · "+x.optString("name")}?:""};val account=Spinner(this@MainActivity).apply{adapter=ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,labels)};box.addView(amount);box.addView(type);box.addView(account);box.addView(date);box.addView(desc);AlertDialog.Builder(this@MainActivity).setTitle("Add transaction").setView(box).setNegativeButton("Cancel",null).setPositiveButton("Save"){_,_->val v=amount.text.toString().toBigDecimalOrNull();if(v==null||v<=java.math.BigDecimal.ZERO){status.text="Enter a valid amount.";return@setPositiveButton};val id=a.optJSONObject(account.selectedItemPosition)?.optLong("id")?:0L;async("Saving transaction…"){FinanceApi.createTransaction(this@MainActivity,id,v.movePointRight(2).toLong(),type.selectedItem.toString(),date.text.toString(),desc.text.toString());data=FinanceApi.bootstrap(this);runOnUiThread{mainUI()};"Saved"}}.show()}
 private fun sync(){if(!hasAccess()){permission();return};async("Syncing bank alerts…"){val r=FinanceApi.syncSms(this,SmsStore.all(this));"Synced ${r.optInt("accepted")} new alerts."}}
 private fun schedule(){val c=Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();val w=PeriodicWorkRequestBuilder<SmsSyncWorker>(15,TimeUnit.MINUTES).setConstraints(c).build();WorkManager.getInstance(this).enqueueUniquePeriodicWork("finance-alert-sync",ExistingPeriodicWorkPolicy.UPDATE,w)}
 private fun async(msg:String,fn:()->String){if(::status.isInitialized)status.text=msg;Thread{try{val out=fn();runOnUiThread{if(::status.isInitialized)status.text=out}}catch(e:Exception){runOnUiThread{if(::status.isInitialized)status.text=e.message?:"Something went wrong."}}}.start()}
}
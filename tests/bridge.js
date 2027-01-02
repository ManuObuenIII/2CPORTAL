window.google={script:{url:{getLocation:function(cb){ var q={}; location.search.replace(/^\?/,"").split("&").forEach(function(kv){ if(kv){ var i=kv.indexOf("="); q[decodeURIComponent(i<0?kv:kv.slice(0,i))]=decodeURIComponent(i<0?"":kv.slice(i+1)); } }); setTimeout(function(){ cb({parameter:q,hash:location.hash.replace(/^#/,"")}); },10); }},run:(function mk(ok,fail){ return new Proxy({}, { get(_,k){
  if(k==="withSuccessHandler") return f=>mk(f,fail);
  if(k==="withFailureHandler") return f=>mk(ok,f);
  return function(){ const a=[].slice.call(arguments).map(x=>JSON.parse(JSON.stringify(x===undefined?null:x)));
    setTimeout(()=>{ if(window.__offline){ fail&&fail(new Error("NetworkError: offline")); return; }
      // As on Apps Script: a name that ends with "_" cannot be called from the page, and while the call runs nobody is known to be looking at it.
      try{ if(/_$/.test(String(k))||typeof window[k]!=="function") throw new Error("google.script.run."+String(k)+" is not a function");
        let r; window.__webCall=true; try{ r=window[k].apply(null,a); } finally{ window.__webCall=false; }
        ok&&ok(r===undefined?null:JSON.parse(JSON.stringify(r))); }catch(e){ console.log("SERVER ERR",k,e.message); fail&&fail(e); } },(window.__slowFns&&window.__slowFns[k])||30); };
// window.__slowFns = { recordStatus: 3000 }: a call of that function reaches the "server" only after so many milliseconds (a slow signal; update 77)
}});})()}};
// Older checks have the drivers start their own trips. A test page that sets window.__driverStarts before it loads gets that switch on.
// They start deliveries too, so the list of office-only trip types is emptied, unless the page asks for the list as delivered (__driverStarts = "two").
if (window.__driverStarts) { DRIVER_STARTS_TRIPS = true; if (window.__driverStarts !== "two") OFFICE_ONLY_TRIP_TYPES = []; }
// The pre-trip check comes before the first trip of a day. The older checks start their trips without it:
// only a test page that sets window.__pretrip before it loads gets the check as delivered (on).
if (!window.__pretrip) PRETRIP_ON = false;
// Update 79: the chassis of a trip comes from the tractor (CHASSIS_FROM_TRACTOR). Older checks type it; only a page that sets window.__chassisLock gets it as delivered.
if (!window.__chassisLock) CHASSIS_FROM_TRACTOR = false;
// The live refresh reloads a screen a few seconds after a change. The older checks change the sheet behind the page and then look at what the
// page still shows: only a test page that sets window.__live before it loads gets the live refresh as delivered (on).
if (!window.__live) LIVE_ON = false;
// A trip the office sends is also written to the driver in the chat (Dispatch). The older checks count chat messages and unread marks:
// only a test page that sets window.__dispatchChat before it loads gets that message as delivered (on).
if (!window.__dispatchChat) DISPATCH_CHAT = false;
// One trip at a time (the trips planned for a driver wait in line) changes what the driver's list and the board show. The older checks
// were written for trips that show at once: only a test page that sets window.__queue before it loads gets the line as delivered (on).
if (!window.__queue) TRIP_QUEUE = false;
// Confirmation by dispatch holds the pay of a finished trip until its EIR is confirmed, and adds a screen and a column to the board. The older checks
// pay a trip as soon as it is finished: only a test page that sets window.__eir before it loads gets the confirmation as delivered (on).
if (!window.__eir) EIR_CONFIRM_ON = false;
// A trip budget from Disbursements is confirmed by its driver, which adds a card to the Status tab and a line to the bell. The older checks count
// those: only a test page that sets window.__budget before it loads gets the confirmation as delivered (on).
if (!window.__budget) BUDGET_CONFIRM_ON = false;
// December 10, 2026. The older checks were written before these rules: only a test page that sets the flag before it loads gets the rule as delivered (on).
//   __eirProofs  the EIR proofs of return by kind of trip (the older checks hand the papers of a Port → Tala trip over with a signature)
//   __planLock   the planner's container details are locked at Container Out, and a loaded container needs its seal no.
//   __budgetAsk  the pop-up on the budget at the start of a trip, and the locked budget of the trip report
//   __short      the short names of places (TCSI for the yard, MICT for the long name of the port)
//   __oldApp     the warning on the board when statuses come from an older version of the driver app (the seeded statuses carry no version)
POR_EIR_PROOFS = !!window.__eirProofs;      // off as delivered since step 61; on for the blocks of the EIR proofs
if (!window.__planLock) { PLAN_DETAILS_LOCKED = false; SEAL_NO_REQUIRED = false; }
if (!window.__budgetAsk) { BUDGET_ASK_AT_START = false; BUDGET_LOCKED = false; }
//   __budgetBlock  the trip budget of a shipment: the column and the tags on Shipments and on the Dispatch form (SHIP_BUDGET_ON), and
//                  a container is assigned only once the encoder set its budget (SHIP_BUDGET_REQUIRED, December 10)
if (!window.__budgetBlock) { SHIP_BUDGET_REQUIRED = false; SHIP_BUDGET_ON = false; }
if (!window.__short) PLACE_SHORT = false;
//   __step56     update step 56 (December 10): a second 20-footer on an Incoming trip (INCOMING_2X20), the locked shipping line and client of a chosen
//                container (SHIP_DETAILS_LOCKED), Incoming / Outgoing as the name of a yard movement (TRIP_NAME_FLOW), NOT YET STARTED / PLANNED
//                (TRIP_STATE_WORDS), the photo of the EIR at Container Dropped (EIR_AT_DROP)
if (!window.__step56) { INCOMING_2X20 = false; SHIP_DETAILS_LOCKED = false; TRIP_NAME_FLOW = false; TRIP_STATE_WORDS = false; EIR_AT_DROP = false; }
//   __step57     update step 57 (December 11): a trip budget sent before its trip goes with the next trip (BUDGET_FOLLOWS_HOURS), a budget released is
//                a new budget on top of the trip's budget (NEW_BUDGET_ON_TOP), the fixed expenses of a trip budget come from the rate matrix
//                (FIXED_FROM_MATRIX), no diesel on the trip report and Trips (TRIP_DIESEL), the Natanggap button on the budget message (BUDGET_IN_CHAT)
if (!window.__step57) { BUDGET_FOLLOWS_HOURS = 0; NEW_BUDGET_ON_TOP = false; NEW_BUDGET_SINCE = "2099-01-01"; FIXED_FROM_MATRIX = false; TRIP_DIESEL = true; BUDGET_IN_CHAT = false; }
//   __step61     update step 61 (December 12): no photos on the Proof of Return (POR_PHOTO_REQUIRED, POR_PHOTO_FIELD), no EIR of the yard (POR_TCSI_EIR),
//                no EIR / gate pass photo at Container Out from the yard (CO_EIR_PHOTO), none on the trip report (REPORT_EIR_PHOTO), the Condition line
//                (TRIP_CONDITION_LINE), the budget of the trip written into Disbursements (BUDGET_PLAN_DISB)
if (!window.__step61) { POR_PHOTO_REQUIRED = true; POR_PHOTO_FIELD = true; POR_TCSI_EIR = true; CO_EIR_PHOTO = "ALL"; REPORT_EIR_PHOTO = true; TRIP_CONDITION_LINE = false; BUDGET_PLAN_DISB = false; }
//   __step62     update step 62 (December 12): Send budget picks the container (BUDGET_BY_CONTAINER), Aking Sahod shows the payslip (SAHOD_AS_PAYSLIP)
if (!window.__step62) { BUDGET_BY_CONTAINER = false; SAHOD_AS_PAYSLIP = false; }
//   __step63     update step 63 (December 12): the Track and trace screen (TRACK_SCREEN), separate chat rooms (HR, Disbursement, Payroll, Security), a used reference no. blocks the photo (REF_BLOCK), the name on a receipt (RECEIPT_NAME)
if (!window.__step63) { TRACK_SCREEN = false; delete CHAT_DEPTS.DISBURSEMENT; delete CHAT_DEPTS.PAYROLL; delete CHAT_DEPTS.SECURITY; CHAT_DEPTS.HR.label = "HR / Payroll";
  CHAT_DEPTS.DISPATCH.label = "Dispatch / Operations"; DISB_CHAT_DEPT = "HR"; BOARD_ROLES.SECURITY = [];
  REF_BLOCK = false; RECEIPT_NAME = false; }
//   __step64     update step 64 (December 12): clients and brokers from the 2C calculator (CALC_ON), the broker sign-in of the tracking page (BROKER_LOGIN),
//                the version number at the top of both apps with what each version added (VERSION_NOTES)
if (!window.__step64) { CALC_ON = false; BROKER_LOGIN = false; VERSION_NOTES = false; }
//   __step65     update step 65 (December 12): the container yard of TCSI with the checker accounts and the CY rate matrix (CY_ON)
if (!window.__step65) { CY_ON = false; }
//   __step66     update step 66 (December 12): Billing, CY charges and E-wallet of a broker, Portal accounts, the booking stop, the client log-in
if (!window.__step66) { BROKER_ACCOUNT = false; WALLET_ON = false; BOOKING_STOP = false; CLIENT_LOGIN = false; }
else if (!window.__step131) BOOKING_STOP = true;      // update 131 delivers it off; the older blocks test the stop
//   __step67     update step 67 (December 12): a broker on the temporary password of the 2C calculator signs in on the tracking page, with a reminder
if (!window.__step67) { BROKER_TEMP_OK = false; }
//   __step70     update step 70 (December 13): no Set budget on Shipments, the trip budget of a container comes from the rate matrix
if (!window.__step70) { SHIP_BUDGET_PREFILL = false; }
//   __step73     update step 73 (December 14): 2C Broker keeps its own passwords, the email after a new password, the users of the accounts, the warehouses of a shipper,
//                the containers that wait on the tracking pages, temporary passwords by email, Track and trace without the containers, the GitHub links, the screens of each user
if (!window.__step73) { BROKER_OWN_PASSWORD = false; PW_CHANGE_EMAIL = false; PORTAL_TEAM = false; SHIPPER_WAREHOUSES = false; TRACK_WAITING = false; ACCT_MAIL_TEMP = false; TRACK_TAB_CONTAINERS = true; APP_LINKS_GITHUB = false; USER_SCREENS = false; }
//   __step81     update step 81 (December 17): the CY checker's dashboard (Incoming / Outgoing, Date in / Date out) (CY_DASH)
if (!window.__step81) { CY_DASH = false; }
//   __step82     update step 82 (December 17): the checker only picks the container no. and the plate no. (CY_SELECT_ONLY)
if (!window.__step82) { CY_SELECT_ONLY = false; CY_IN_LATEST_ONLY = false; }
//   __step89     update step 89 (December 18): the live view of a container on the tracking pages (map, trailer icon, minutes left, driver card)
if (!window.__step89) { TRACK_LIVE = false; CLIENT_TYPES = false; REVIEW_ON = false; TRACK_CALL_DRIVER = false; }      // CLIENT_TYPES: update 89, trucking and CY clients
if (!window.__oldApp) OLD_APP_WARN = false;
//   __step75     update step 75 (December 15): the Shipments tab of 2C Broker (BROKER_SHIP), and the board's menu in groups that open and close.
//                The older checks click any screen of the menu: without __step75 every group starts open.
if (!window.__step75) { BROKER_SHIP = false; window.__navAllOpen = true; }
//   __step76     update step 76 (December 15): Budget planning (BUDGET_PLAN_ON), for the account types BUDGET PLANNER and FINANCE; an Admin has it too.
if (!window.__step76) { BUDGET_PLAN_ON = false; }
//   __step77     update step 77 (December 15): the quick speed wins of the driver app: a status tap, a chat message and a budget the driver confirms show at
//                once and are saved in the background (FAST_SAVE); Aking Byahe and Sahod show the lists kept from the last time (KEEP_SECS).
//                The lists of the start sent only when they changed (INIT_SAME) stays on for every check: nothing on the screen depends on it.
if (!window.__step77) { FAST_SAVE = false; KEEP_SECS = 0; }
//   __step84     update step 84 (December 18): a form shows "✓ Naipasa" / "✓ Submitted" at once and is saved in the background (FAST_FORMS: the driver app's forms,
//                the board's Dispatch form). Each tab read once per request (READ_ONCE) stays on for every check: mock.js compares each read from memory with the sheet.
if (!window.__step84) { FAST_FORMS = false; }
//   __step87     update step 87 (December 18): the list of Shipments has no Trip budget column while the rate matrix gives the budget (SHIP_BUDGET_COLUMN false),
//                and the booking date & time is typed there, in a column of its own (SHIP_BOOKING_EDIT). Older checks read the list cell by cell.
if (!window.__step87) { SHIP_BUDGET_COLUMN = true; SHIP_BOOKING_EDIT = false; }
//   __step90     update step 90 (December 18): the Incoming sheet is OCL's, only read (INCOMING_WRITE "NONE"), OCL as the client of its containers.
//                Without it the board tests keep the office's own sheet as before: the portal writes into it, gives no client and reads every row whoever trucks it.
if (!window.__step90) { INCOMING_WRITE = "ALL"; INCOMING_CLIENT = ""; INCOMING_TRUCKING = []; }
//   __step92     update step 92 (December 19): a client's tracking page lists a container at the port only once its gate pass is released (TRACK_GATEPASS_FIRST).
//                Older checks see the containers at the port and those still with the broker on the client's page, as before.
if (!window.__step92) { TRACK_GATEPASS_FIRST = false; }
//   __step95     update step 95 (December 19): the board opens with the copy it kept and screens show their kept lists at once (KEEP_SCREENS); the driver
//                app keeps Aking Byahe and Sahod on the phone (KEEP_ON_PHONE). Older checks count the readings and expect each opening to wait for the sheet.
if (!window.__step95) { KEEP_SCREENS = false; KEEP_ON_PHONE = false; }
// update 95: the ready answer of the board (BOARD_READY_SECS) is kept only on a page that sets __step95; older checks change the sheet behind the page and read again
if (!window.__step95) { BOARD_READY_SECS = 0; }
//   __step20dec  December 20: a broker's first sign-in with the calculator's password chooses a 2C Broker password (BROKER_FIRST_CHANGE), the Client tab
//                of the Masterlist by broker with addresses and emails (MLIST_CLIENT_VIEW).
if (!window.__step20dec) { BROKER_FIRST_CHANGE = false; MLIST_CLIENT_VIEW = false; SHIP_ADDR_PICKER = false; }
//   __clientMail20  December 20: emails to the client when the entry is lodged and when the gate pass is released, and lodged containers on 2C Shipper
//                (CLIENT_MAIL_ON, CLIENT_SEE_LODGED). The browser checks were written without them; servertest.js checks them.
if (!window.__clientMail20) { CLIENT_MAIL_ON = false; CLIENT_SEE_LODGED = false; }
//   __step96     update step 96 (December 20): Planner opens on the tab Assign driver (PLAN_ASSIGN_TAB). Older checks open it on the plan per driver.
if (!window.__step96) { PLAN_ASSIGN_TAB = false; }
//   __step104    update step 104 (December 22): the truck route of the 2C calculator in the navigation and the off-route pop-up. Older checks keep the car route.
if (!window.__step104) { TRUCK_ROUTE_ON = false; }
//   __step102    update step 102 (December 22): Musika, the driver's reviews, driving hours, the radio, Fleet upkeep, LCT warnings. Older checks count the
//                tiles of the Menu and the screens of the board without them.
if (!window.__step102) { MUSIC_ON = false; DRIVER_REVIEWS = false; HOURS_ON = false; RADIO_ON = false; UPKEEP_ON = false; LCT_WARN_ON = false; }
//   __step100    update step 100 (December 21): Pre-advised on Booking, and a Booker's board locked until those with a gate pass and a pre-advise are booked.
if (!window.__step100) { PREADVISE_ON = false; BOOKER_LOCK = false; }
//   __step101    update step 101 (December 22): the Pre-adviser screen, and the Booker's board locked until the empties with an LCT have a return booking.
if (!window.__step101) { PREADV_ON = false; }
//   __step105    update step 105 (December 22): the tabs of the Masterlist kept ready in the script cache (MLIST_READY_SECS). Older checks change the sheet behind the page.
if (!window.__step105) { MLIST_READY_SECS = 0; }
//   __step106    update step 106 (December 23): the Incoming sheet read behind the screen (INCOMING_BACKGROUND). Older checks expect it read by the refresh itself.
if (!window.__step106) { INCOMING_BACKGROUND = false; }
//   __step113    update step 113 (December 27): no form Plan a trip on Planner (PLAN_FORM), the destination of a port container picked in its row (PLAN_PICK_DEST),
//                the trips with a driver on Dispatch (PLAN_TO_DISPATCH), single or double detected (DOUBLE_DETECT).
if (!window.__step113) { PLAN_FORM = true; PLAN_PICK_DEST = false; PLAN_TO_DISPATCH = false; DOUBLE_DETECT = false; }
//   __step110    update step 110 (December 23): the storage fee of the port on Booking and in the booker's window, and the Masterlist tab Port Storage.
if (!window.__step110) { PORT_FEE_ON = false; }
//   __step109    update step 109 (December 23): every container of the Incoming sheet has the broker INCOMING_BROKER (One Crystal Logistics OPC), its column names the client.
if (!window.__step109) { INCOMING_BROKER = ""; }
//   __step103    update step 103 (December 22): the automatic emails of the Pre-adviser screen
if (!window.__step103) { PREADV_MAIL = false; }
//   __step120    update step 120 (December 28): the empty returns are off Booking (BOOKING_EMPTIES) and do not lock the booker (PREADV_LCT_LOCK).
if (!window.__step120) { BOOKING_EMPTIES = true; PREADV_LCT_LOCK = true; }
//   __step121    update step 121 (December 28): the empty on the driver's trailer below a planned import (PLAN_MOUNTED).
if (!window.__step121) { PLAN_MOUNTED = false; }
if (!window.__step124) { TRAVEL_ON = false; }      // update step 124: travel and waiting times, the ETA on Fleet
if (!window.__step123) { AUTO_BACK = false; FLEET_LEAN = false; ADDR_TYPED = true; }      // update step 123: the portal decides where the empty goes
if (!window.__step122) { FLEET_WORK = false; PLANNER_ONLY = false; }      // update step 122: the planner works on Fleet
if (!window.__step141) ASSIGN_TAB = false;      // update step 141: the planner's screen Assign trips, and no container lists on Fleet
if (!window.__step150) { ETA_FROM_GPS = false; }      // update step 150: the ETA to the port from the GPS of the truck
if (!window.__step147) { FLEET_WAITS = false; FLEET_PLACE = false; }      // update step 147: WAITING FOR INSTRUCTION and the Location on Fleet
if (!window.__step179) BOOK_EXPIRES = false;      // update step 179: an expired booking counts as Unbooked on the Dashboard and on Booking
if (!window.__step170) ADVISED_FIRST = REACH_ONLY = false;      // update step 170: an empty return before an import on Assign trips
if (!window.__step146) { ASSIGN_ONE_IMPORT = false; ASSIGN_NEEDS_DELIVERY = false; }      // update step 146: one import for each driver and a preferred delivery on Assign trips
if (!window.__step140) { RETURN_ASK_ON = false; YARD_ENDS_TRIP = false; YARD_STARTS_TRIP = false; }      // update step 140: the driver asks dispatch where the empty goes, and waits for the answer
if (!window.__step138) { EMPTY_PHOTOS_ON = false; }      // update step 138: the photos of the empty container after unloading. Older checks go straight to the empty return
//   __step171    update step 171 (January 3): the destination hidden until the container is on the truck (DEST_HIDDEN), the budget of an import after the rider
//                (RIDER_BUDGET_FIRST). Older checks read the destination on the trip card and answer the budget at the start.
if (!window.__step171) { DEST_HIDDEN = false; RIDER_BUDGET_FIRST = false; }

// Test data shaped like DATABASE 2C (made-up people and logins)
(function(){
  const S=window.__Sheet, db=window.__DB;
  // The office's Incoming sheet is another spreadsheet: the tests start without it (the Script Property says OFF), and the tests of it make their own
  window.__props.INCOMING_SHEET_ID="OFF";
  window.__props.OCL_SHEET_ID="OFF";      // update 91: the tests never open OCL's real sheet
  // The movements have a spreadsheet of their own too: the tests start without it, so the movements are in BILLING RATES as before, and the tests of it make their own
  window.__props.MOVEMENT_SHEET_ID="OFF";
  db.tabs.push(new S("MANPOWER",[["NAME","POSITION","Contact#","ADDED BY","DEPARTMENT","email address","QR","PHOTO","DIGITAL ID","id-number","status","HIRING DATE","ID BACK","EMERGENCY CONTACT PERSON","EMERGENCY CONTACT NUMBER","DISPATCHER","COMPANY","FACEBOOK","E-SIGNATURE","ADDRESS"],
    ["JUAN DELA CRUZ","TRAILER DRIVER","0917 000 0001","hr1","OPERATIONS","juan@example.com","https://drive.google.com/file/d/1QrCodeAbCdEfGhIjKlMnOpQrStUvWx/view","","https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view","2C-0001","ACTIVE","03/15/2023","","MARIA DELA CRUZ","0917 000 0099","dispatch@example.com","2C","","1SignatureAbCdEfGhIjKlMnOpQrStUvWx","BRGY. TALA, CALOOCAN CITY"],
    ["PEDRO SANTOS","TRAILER DRIVER","0917 000 0002","","OPERATIONS","pedro@example.com","","","","2C-0002","ACTIVE","","","","","dispatch@example.com","2C"],
    ["MARIO REYES","TRAILER DRIVER","0917 000 0003","","OPERATIONS","","","","","2C-0003","ACTIVE","","","","","","2C"],
    ["ANA LOPEZ","PLANNER","0917 000 0004","","","","","","","2C-0100","ACTIVE"]]));
  db.tabs.push(new S("PLATE",[["PLATE","DESIGNATION","MAKE","DISPLACEMENT","UNIT","YEAR MODEL"],["NAA 1234","TRAILER TRUCK","FOTON","","TRACTOR HEAD","2023"],["NBB 5678","TRAILER TRUCK","FOTON","","TRACTOR HEAD",""],["NCC 9012","T","","","TRACTOR HEAD",""]]));
  db.tabs.push(new S("TRUCK ASSIGN",[["Timestamp","Trailer Driver","PLATE","Action","User"],
    ["01/05/2026 08:00","Juan Dela Cruz","NCC 9012","ASSIGN","hr1"],["03/02/2026 09:30","Juan Dela Cruz","NCC 9012","REMOVE","hr1"],
    ["03/02/2026 09:31","Juan Dela Cruz","NAA 1234","ASSIGN","hr1"],["","PEDRO SANTOS","NBB 5678","ASSIGN",""],["03/02/2026 09:40","Mario Reyes","NCC 9012","ASSIGN",""]]));
  // More of the admin site's tabs, laid out like the real ones: documents, gate log, in / out record, change logs
  const day=(n)=>{ const d=new Date(Date.now()+n*86400000); return (d.getMonth()+1)+"/"+d.getDate()+"/"+d.getFullYear(); };
  db.tabs.push(new S("DOCUMENTS",[["ID","KIND","OWNER","DOCUMENT","NUMBER","EXPIRY DATE","REMARKS","UPDATED AT","UPDATED BY","FILE"],
    ["D1","DRIVER","JUAN DELA CRUZ","MEDICAL / DRUG TEST","MD-2026-118",day(12),"renew before the 15th","","hr1","https://drive.google.com/file/d/1DocMedicalAbCdEfGhIjKlMnOpQrStUv/view"],
    ["D2","TRUCK","NAA 1234","LTO REGISTRATION (OR/CR)","OR-778899",day(200),"","","hr1",""],
    ["D3","TRUCK","NAA 1234","INSURANCE","POL-5521",day(-3),"","","hr1",""],
    ["D4","DRIVER","PEDRO SANTOS","DRIVER'S LICENSE","N02-11-222333",day(400),"","","hr1",""],
    ["D5","TRUCK","NBB 5678","INSURANCE","POL-9900",day(90),"","","hr1",""],
    ["D6","COMPANY","2C CRYSTAL TRUCKING","PERMIT","BP-1",day(30),"","","hr1",""]]));
  db.tabs.push(new S("STATUS",[["TIMESTAMP","PLATE","DRIVER","GATE","GATE STATUS","CARGO STATUS","MAINTENANCE","OPERATION","TALA","Keys","Security","KEY RECEIVER","KEY TIME RECEIVED","Maintenance User","Maintenance Remarks","EXIT TIME","Ops User","Tala User"],
    ["11/28/2026 06:10","NAA 1234","Juan Dela Cruz","GATE 1","IN","Empty","","","","","guard1","","","","","11/28/2026 14:45","",""],
    ["11/30/2026 05:55","NAA 1234","Juan Dela Cruz","GATE 1","IN","Loaded","","","","","guard1","","","","","","",""],
    ["11/30/2026 07:20","NBB 5678","PEDRO SANTOS","GATE 2","IN","Bare","","","","","guard1","","","","","","",""]]));
  db.tabs.push(new S("EmployeeLog",[["Timestamp","Employee Name","Position","Location","Action Status","Remarks","Logged By"],
    ["11/30/2026 05:50","JUAN DELA CRUZ","TRAILER DRIVER","TALA GARAGE","IN","","guard1"],
    ["11/30/2026 18:05","JUAN DELA CRUZ","TRAILER DRIVER","TALA GARAGE","OUT","half day","guard1"],
    ["11/30/2026 06:00","PEDRO SANTOS","TRAILER DRIVER","TALA GARAGE","IN","","guard1"]]));
  db.tabs.push(new S("MANPOWER LOG",[["TIMESTAMP","SUBJECT","ACTION","BEFORE","AFTER","BY"],
    ["11/20/2026 10:00","JUAN DELA CRUZ","EDIT","Contact#: 0917 000 0000","Contact#: 0917 000 0001","HR Carla (hr1@example.com)"],
    ["11/21/2026 10:00","PEDRO SANTOS","EDIT","","","HR Carla (hr1@example.com)"]]));
  db.tabs.push(new S("DISPATCHER LOG",[["DATE","DRIVER","BEFORE","AFTER","BY"],
    ["11/22/2026 09:00","JUAN DELA CRUZ","","dispatch@example.com","HR Carla (hr1@example.com)"]]));
  db.tabs.push(new S("TALA 2C MOVEMENTS",[["KEY","MOVE","DATE TIME","CONTAINER NO.","SIZE","SHIPPING LINE","CONDITION","CONSIGNEE","DRIVER","PLATE NO","PRINCIPAL","TRUCKING","FILE","UPLOADED AT","UPLOADED BY"],
    ["FCIU4475576|IN|29874445","IN","10/20/2026 11:25","FCIU4475576","20","RCL","EMPTY","IAN TAN","CABACABA, JIMMY","NHF8982","OCL","2C CRYSTAL TRUCKING","5_62.xlsx","27/10/2026","Jam"]]));
  db.tabs.push(new S("TALA CONTAINERS",[["PRINCIPAL","SHIPPING LINE","CONTAINER NO.","SIZE"],["OCL","MAERSK","CAAU6556742","40"],["OCL","TS LINES","TSLU1234560","40"]]));
  db.tabs.push(new S("USERNAME",[["USERNAME","PASSWORD","ACCOUNT","SITE LINK","ADMIN","Nickname","User Photo","MUST CHANGE PASSWORD"],
    ["dispatch","test-pass-1","Admin","","owner@example.com","Dispatcher Ana","",""],
    ["planner1","test-pass-2","Dispatcher","","owner@example.com","Planner Ben","",""],
    ["hr1","test-pass-3","HR","","owner@example.com","HR Carla","",""],
    ["guard1","test-pass-4","Security","","owner@example.com","Guard Dan","",""]]));
  // Gate fuel log and tank deliveries, written the way the real tabs are (day first, text)
  db.tabs.push(new S("FUEL",[["TIMESTAMP","PLATE","LITERS","ODOMETER","USERNAME"]]));
  db.tabs.push(new S("FUEL TANK",[["DATE","LITERS","AMOUNT","SUPPLIER","REMARKS","ADDED BY","ADDED AT"],["01/01/2026 08:00","10000","90","DECHO","","",""]]));
  db.tabs.push(new S("SALARY MATRIX",[["ROUTE","20","40"],["Port to Tala","800","1000"],["Port to Warehouse","1200","1500"],["Port to Warehouse 2 drops","1500","1900"],["Tala to Warehouse","900","1100"],["Empty Return","500","600"]]));
})();

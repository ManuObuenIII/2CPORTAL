// Update 83: a made-up "Masterlists" Google Sheet in the layout of the real one (title rows on top, a blank first row, formulas).
// Every name and number here is invented. mlSample() puts it into __BOOKS under the id 'MLTEST' and returns it.
function mlSample(){
  const S=__Sheet, b=new __SS([
    new S('Penalty',[[],['-','Penalty','Amount','Description','Particulars','Module'],['','Arrived',0,'','Arrived','PENALTY'],['','Early In',1500,'','Penalty','PENALTY'],['','No Show',3000,'','Penalty','PENALTY']]),
    new S('Tabs - Reimbursable',[['-','Zone','Amount','Description','Module'],['','0:00',0,'Free','TABS'],['','3:00',300,'Medium','TABS'],['','6:00',500,'High','TABS']]),
    new S('Broker',[['Sort Num','Broker SL Code','Broker SL Name','Status'],['0','TBR1','Test Broker One','Active'],['1','TBR2','Test Broker Two','Inactive']]),
    new S('TALA to Empty Return',[['','','','OUTGOING'],['','TYPE','CY','SET BUDGET','EXPENSES','EXCESS BUDGET','FROM PORTS'],['MM','CY EASY','Test Yard A',2500,2100,'=D3-E3',''],['NB','CY FAR','Test Yard B',3000,2600,'=D4-E4','']]),
    new S('Port - Return ',[['','','','Billing Reimburse'],['','','','Payroll Expense'],['Trucking Rate','Distance','Ports/CY','Cash','Shipping Lines'],['','3.2 km','Test Port Gate 1',0,'LINE A,LINE B'],['','7.1 km','Test CY 7',1800,'LINE C']]),
    new S('Client',[['Broker Code','Client Name','Client Code','Status','Contact'],['','','','','Person'],['TBR1','Test Client Alpha','TCA','Active','Ana'],['TBR1','Test Client Beta','TCB','Active','Ben']])
  ]);
  b.id='MLTEST'; b.title='Masterlists (test)';
  b.tabs[1].frozen=1; b.tabs[2].frozen=1; b.tabs[5].frozen=2; b.tabs[3].frozen=2;
  b.tabs[4].formats={'4:4':'#,##0.00','5:4':'#,##0.00'};
  __BOOKS['MLTEST']=b;
  return b;
}

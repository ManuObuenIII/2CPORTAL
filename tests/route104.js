// Update 104: the truck route of the 2C calculator in the driver's navigation; off the route (or on a prohibited road) → a pop-up for dispatch
const { chromium } = require('playwright'); const path = require('path'); let fails=0; const ok=(c,m)=>{ console.log((c?'  ok: ':'  FAIL: ')+m); if(!c) fails++; };
(async()=>{ const b=await chromium.launch(); const LF=path.resolve('leaflet');
  console.log('— update 104: driver app');
  const c = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.6104,longitude:120.9502, accuracy:15}, permissions:['geolocation'] });
  await c.addInitScript(()=>{ window.__step104=true; window.__driverStarts=true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){} });
  const g = await c.newPage(), errs=[]; let road='Radial Road 10';
  g.on('pageerror', e=>errs.push(e.message));
  await g.route(/unpkg\.com\/leaflet/, r => r.fulfill({ path: path.join(LF, r.request().url().split('/dist/')[1].split('?')[0]) }));
  await g.route(/project-osrm\.org\/nearest/, r => r.fulfill({ contentType:'application/json', body: JSON.stringify({ code:'Ok', waypoints:[{ name: road, distance: 6 }] }) }));
  await g.route(/googleapis|gstatic|openstreetmap|maps\.google\.com|project-osrm\.org\/route/, r=>r.abort());
  await g.goto('file://' + path.resolve('test.html')); await g.waitForSelector('#loginView:not([hidden])');
  await g.evaluate(()=>{ setupPortal();
    window.__trAsked=[];
    // the server's Google part is not reachable in the test: the truck route is a made-up line MICT → north (as from the calculator)
    driverTruckRoute_ = function(p) { __trAsked.push(p); const pts=[]; for (let i=0;i<=40;i++) pts.push([14.6104+i*0.00225, 120.9502+i*0.00082]);
      return { ok:true, source:'calc', routeId:'N02-KARUHATAN', routeName:'R-10, Harbor Link, exit Karuhatan', pts:pts, secs:1800, m:10500, to:p.to,
        steps:[{ maneuver:{ type:'turn', modifier:'left', location:[120.9502,14.6104] }, name:'Radial Road 10' }, { maneuver:{ type:'arrive', modifier:'', location:[120.983,14.7004] }, name:'' }],
        rules:{ prohibited:[{ road:'Skyway', words:['Skyway'] }], edsa:TRUCK_EDSA_BOX, windows:TRUCK_WINDOW_LIST, banText:TRUCK_BAN_TEXT } }; };
    const D=__DB.getSheetByName('DESTINATIONS'); D.rows.push(['MICT','https://maps.google.com/?q=14.6104,120.9502',''], ['IAN TAN WAREHOUSE','https://maps.google.com/?q=14.7004,120.9830','']); });
  await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn'); await g.waitForSelector('#appView:not([hidden])');
  await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret103'); await g.fill('#pwNew2','secret103'); await g.click('#pwGo');
  await g.waitForFunction(()=>app.st && !document.querySelector('#sheetRoot .sheet'));
  ok(await g.evaluate(()=>app.init.truckRoute && app.init.truckRoute.on===true && app.init.truckRoute.meters===300 && app.init.truckRoute.mins===2), 'the app is told the truck route is on: 300 m for 2 minutes');
  await g.evaluate(()=>{ ARR.boot=0; app.init.autoArrive.on=false; app.init.autoNav.on=false; app.init.askLeave.on=false; app.init.truckRoute.mins=0.03;      // 2 seconds in the test
    app.st=Object.assign({}, app.st, { status:'On The Way Drop', pickup:'MICT', drop:'IAN TAN WAREHOUSE', drop2:'', dropNo:1, tripType:'PORT_WH', tripId:'T103', queued:false, saving:false }); renderStatus(); });
  await c.setGeolocation({ latitude:14.6150, longitude:120.9519, accuracy:15 });
  await g.waitForFunction(()=>TRT.route && TRT.route.pts.length===41, null, { timeout:8000 }).catch(()=>{});
  ok(await g.evaluate(()=>TRT.route && TRT.route.src==='calc' && __trAsked.length===1 && __trAsked[0].to==='IAN TAN WAREHOUSE' && __trAsked[0].from.name==='MICT'),
     'on the way to the drop, the app asks once for the truck route from the pickup (MICT) to the drop');
  await g.evaluate(()=>openPlaceMap('IAN TAN WAREHOUSE')); await g.waitForSelector('#dmNav:not([disabled])', { timeout:8000 }); await g.click('#dmNav');
  await g.waitForFunction(()=>NAV && NAV.route && NAV.route.truck, null, { timeout:8000 }).catch(()=>{});
  ok(await g.evaluate(()=>NAV.route.truck && NAV.route.pts.length===41 && /Ruta ng truck: R-10, Harbor Link, exit Karuhatan/.test($('navWarn').textContent) && !$('navWarn').hidden),
     'the navigation draws the truck route of the calculator and names it: ' + await g.evaluate(()=>$('navWarn').textContent));
  await g.evaluate(()=>{ if(NAV.watch!==null){ navigator.geolocation.clearWatch(NAV.watch); NAV.watch=null; } });
  const fix=(lat,lon)=>g.evaluate(([lat,lon])=>{ gpsGot({ coords:{ latitude:lat, longitude:lon, accuracy:12 } }); navFix(NAV,{ lat:lat, lon:lon, acc:12, spd:8, hd:20, at:Date.now() }); },[lat,lon]);
  await fix(14.6330, 120.9585);
  ok(await g.evaluate(()=>!NAV.backLine && TRT.offSince===0), 'on the route: nothing is said');
  await fix(14.6330, 120.9640); await g.waitForTimeout(600);      // about 550 m east of the line
  ok(await g.evaluate(()=>!!NAV.backLine && /Wala kayo sa ruta ng truck/.test($('navWarn').textContent) && NAV.route.truck), 'off the route: a red dashed line back to it, and the route is not replaced by the car route');
  await g.waitForTimeout(2200); await fix(14.6332, 120.9641); await g.waitForTimeout(600);
  const off = await g.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.filter(r=>r[3]==='ROUTE').map(r=>r[4]));
  ok(off.length===1 && /^OFF THE TRUCK ROUTE \(\d+ m away\) · going to IAN TAN WAREHOUSE/.test(off[0]), 'off the route for the set time: dispatch is told (bell line ROUTE): ' + off[0]);
  ok(await g.evaluate(()=>/Naabisuhan ang dispatch/.test([...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' '))), 'and the driver reads that dispatch was told');
  await g.screenshot({ path:'shots/d166-off-truck-route.png' });
  await fix(14.6332, 120.9642); await g.waitForTimeout(300);
  ok(await g.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.filter(r=>r[3]==='ROUTE').length===1), 'told once, not at every fix');
  await fix(14.6400, 120.9611); await g.waitForTimeout(500);
  const back = await g.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.filter(r=>r[3]==='ROUTE').map(r=>r[4]));
  ok(back.length===2 && back[1]==='Back on the truck route to IAN TAN WAREHOUSE' && await g.evaluate(()=>!NAV.backLine), 'back on the route: dispatch is told it is back, the red line goes');
  // a prohibited road by its name (twice, 30 seconds apart)
  road='Skyway';
  await g.evaluate(()=>{ TRT.roadAt=0; }); await fix(14.6420, 120.9640); await g.waitForTimeout(500);
  await g.evaluate(()=>{ TRT.roadAt=0; }); await fix(14.6421, 120.9641); await g.waitForTimeout(500);
  const ban = await g.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.filter(r=>r[3]==='ROUTE').map(r=>r[4]));
  ok(ban.some(t=>/^ON A ROAD TRUCKS MAY NOT USE: Skyway/.test(t)) && /Bawal sa truck ang Skyway/.test(await g.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' ')+$('navWarn').textContent)),
     'on the Skyway (its name on the map, twice): the driver is told and dispatch gets a red line');
  await g.screenshot({ path:'shots/d167-prohibited-road.png' });
  ok(!errs.length, 'no page error: ' + errs.join(' | '));

  console.log('— update 104: the office board');
  const bc=await b.newContext({ viewport:{width:1366,height:768}, timezoneId:'Asia/Manila' }); const s=await bc.newPage(), berr=[];
  s.on('pageerror', e=>berr.push(e.message));
  await bc.addInitScript(()=>{ window.__step104=true; });
  await s.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r=>r.abort());
  await s.goto('file://'+path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(800);
  await s.evaluate(()=>{ const t=loginUser('2C-0001','000000').token; reportRouteAlert(t,{ kind:'OFF', plate:'NAA 1234', to:'IAN TAN WAREHOUSE', meters:650, road:'Roxas Boulevard' }); reportRouteAlert(t,{ kind:'BANNED', plate:'NAA 1234', road:'Skyway', to:'IAN TAN WAREHOUSE' }); });
  await s.click('#refreshBtn'); await s.waitForFunction(()=>document.querySelectorAll('#leavePops .leave-pop').length===2, null, { timeout:8000 }).catch(()=>{});
  const pops = await s.evaluate(()=>[...document.querySelectorAll('#leavePops .leave-pop')].map(p=>p.className+'|'+p.querySelector('.lp-ic').textContent+'|'+p.querySelector('span').textContent));
  ok(pops.length===2 && pops.some(p=>/warn\|⚠️\|OFF THE TRUCK ROUTE \(650 m away\)/.test(p)) && pops.some(p=>/bad\|⛔\|ON A ROAD TRUCKS MAY NOT USE: Skyway/.test(p)), 'dispatch gets the pop-ups: yellow off the route, red on a prohibited road: ' + pops.join(' / '));
  await s.waitForTimeout(3500); await s.screenshot({ path:'shots/b255-route-popups.png' });
  ok(!berr.length, 'no page error on the board: ' + berr.join(' | '));
  await b.close();
  console.log(fails ? '\n' + fails + ' FAILED' : '\nUPDATE 104 (TRUCK ROUTE): ALL PASSED'); process.exit(fails ? 1 : 0);
})();

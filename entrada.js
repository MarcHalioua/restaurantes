/* Entrada: «foodie» se escribe a mano, cae la aceituna y el logo baja a su sitio
   mientras asoma el mapa. Solo al abrir la app desde cero.
   Para que no dé tirones: la escritura repinta solo el trocito que avanza, y la aceituna y la
   bajada son animaciones de transform y opacity, que el móvil mueve aunque la página esté ocupada.
   Se carga la primera, antes de que se pinte nada, y si falla la app abre igual. */
(() => {
  'use strict';
  // Generado a partir de foodie.svg con logo/trazos.py. TINTA es la letra; cada trazo es el
  // recorrido del bolígrafo en orden de escritura: x, y, radio, x, y, radio…
  const TINTA = 'M5.4 -34.7Q21 -22.5 46.9 -22.5Q74.7 -22.5 99.4 -31.2Q124 -40 145.5 -54.4Q167 -68.8 185.1 -86.4Q203.1 -104 217.5 -121.8Q231.9 -139.6 242.9 -155.5Q253.9 -171.4 260.7 -182.1H288.1Q281.2 -170.4 269.3 -152.1Q257.3 -133.8 241 -113.3Q224.6 -92.8 204.1 -72Q183.6 -51.3 158.9 -34.7Q134.3 -18.1 106.4 -7.6Q78.6 2.9 47.4 2.9Q33.7 2.9 20.8 -0.2Q7.8 -3.4 -4.4 -10.3Q-20.5 29.3 -35.9 67.4Q-51.3 105.5 -65.2 139.6Q-79.1 173.8 -90.8 202.6Q-102.5 231.4 -111.3 252.7Q-120.1 273.9 -125 286.4Q-129.9 298.8 -130.4 299.3L-181.6 273.9Q-156.7 215.3 -137 166.5Q-117.2 117.7 -100.3 75.2Q-83.5 32.7 -68.6 -4.6Q-53.7 -42 -38.6 -77.1Q-46.4 -88.4 -50 -99.1Q-53.7 -109.9 -54.7 -116.7Q-55.7 -127.9 -48.6 -135.5Q-41.5 -143.1 -30.3 -143.1Q-21 -143.1 -13.2 -136.7Q1.5 -171.9 12.9 -198.5Q24.4 -225.1 32.2 -243.2Q41 -264.2 47.9 -279.8Q90.3 -379.9 126.7 -452.9Q163.1 -525.9 193.8 -576.9Q224.6 -627.9 250 -659.4Q275.4 -690.9 296.1 -708.5Q316.9 -726.1 333.5 -732.2Q350.1 -738.3 363.3 -738.3Q384.8 -738.3 399.7 -728.8Q414.6 -719.2 416.5 -696.3Q418.5 -673.8 408.4 -639.6Q398.4 -605.5 381.1 -567.1Q363.8 -528.8 340.8 -489.7Q317.9 -450.7 293.9 -418Q248.5 -356.4 211.7 -315.9Q174.8 -275.4 147 -250.5Q119.1 -225.6 100.6 -213.6Q82 -201.7 73.2 -197.3Z M386.2 -689Q385.7 -697.3 382.6 -703.4Q379.4 -709.5 369.6 -709.5Q363.8 -709.5 354.5 -706.8Q345.2 -704.1 332.8 -695.3Q320.3 -686.5 304.7 -669.4Q289.1 -652.3 269.8 -623.5Q250.5 -594.7 227.8 -552.2Q205.1 -509.8 179.2 -449.7Q162.1 -411.6 139.6 -357.2Q117.2 -302.7 90.3 -239.3Q113.3 -255.4 138.4 -279.5Q163.6 -303.7 189.2 -332.8Q214.8 -361.8 239.7 -394.5Q264.6 -427.2 287.1 -460.9Q309.6 -494.6 328.4 -527.8Q347.2 -561 360.6 -591.1Q374 -621.1 380.9 -646.2Q387.7 -671.4 386.2 -689Z M536.1 -132.8Q538.1 -132.3 540 -132.3Q542 -132.3 544.4 -132.3Q558.1 -132.3 569.3 -135Q580.6 -137.7 590.1 -143.6Q599.6 -149.4 608.4 -158.9Q617.2 -168.5 625.5 -182.1L643.1 -168.5Q619.6 -135.3 594.7 -122.1Q569.8 -108.9 542 -108.9Q531.7 -108.9 523.9 -110.8Q502.9 -75.7 479 -51Q455.1 -26.4 430.2 -10.7Q405.3 4.9 380.9 12Q356.4 19 335.4 19Q314 19 295.7 11.5Q277.3 3.9 264.2 -10.3Q251 -24.4 243.7 -43.9Q236.3 -63.5 236.3 -87.9Q236.3 -112.3 244.1 -137.7Q252 -163.1 265.4 -188Q278.8 -212.9 296.9 -236.1Q314.9 -259.3 335.9 -279.3Q356.9 -299.3 379.4 -315.4Q401.9 -331.5 424.3 -341.8L439.9 -321.3Q414.1 -302.7 387.5 -274.4Q360.8 -246.1 339.1 -212.4Q317.4 -178.7 303.5 -142.3Q289.6 -106 289.6 -71.8Q289.6 -41 303.2 -24.2Q316.9 -7.3 344.7 -7.3Q366.2 -7.3 387.2 -16.1Q408.2 -24.9 428.2 -40Q448.2 -55.2 466.8 -75.9Q485.4 -96.7 502 -120.1Q487.8 -128.4 477.1 -142.3Q466.3 -156.2 459 -174.1Q451.7 -191.9 448 -212.4Q444.3 -232.9 444.3 -254.4Q444.3 -275.9 449.7 -294.9Q455.1 -314 464.6 -328.4Q474.1 -342.8 486.8 -351.1Q499.5 -359.4 514.6 -359.4Q528.3 -359.4 539.1 -352.3Q549.8 -345.2 557.1 -332.8Q564.5 -320.3 568.4 -303.2Q572.3 -286.1 572.3 -266.6Q572.3 -252 569.8 -234.4Q567.4 -216.8 562.7 -199Q558.1 -181.2 551.5 -163.8Q544.9 -146.5 536.1 -132.8Z M469.7 -254.4Q469.7 -240.2 472.2 -223.6Q474.6 -207 480 -191.4Q485.4 -175.8 493.7 -162.4Q502 -148.9 514.2 -141.1Q522.9 -158.2 529.1 -176Q535.2 -193.8 539.3 -210.4Q543.5 -227.1 545.2 -241.5Q546.9 -255.9 546.9 -266.6Q546.9 -281.2 544.4 -293.5Q542 -305.7 537.8 -314.7Q533.7 -323.7 527.6 -328.9Q521.5 -334 514.2 -334Q504.4 -334 496.1 -327.4Q487.8 -320.8 481.9 -309.8Q476.1 -298.8 472.9 -284.4Q469.7 -270 469.7 -254.4Z M900.9 -132.8Q902.8 -132.3 904.8 -132.3H909.2Q922.9 -132.3 934.1 -135Q945.3 -137.7 954.8 -143.6Q964.4 -149.4 973.1 -158.9Q981.9 -168.5 990.2 -182.1L1007.8 -168.5Q984.4 -135.3 959.5 -122.1Q934.6 -108.9 906.7 -108.9Q896.5 -108.9 888.7 -110.8Q886.9 -107.7 885 -104.7V-150H910.4Q906 -140.8 900.9 -132.8Z M1534.7 -641.6Q1529.3 -633.8 1517.1 -615.7Q1504.9 -597.7 1488.8 -572.8Q1472.7 -547.9 1453.9 -517.6Q1435.1 -487.3 1416.3 -455.1Q1397.5 -422.9 1379.6 -389.9Q1361.8 -356.9 1348.1 -326.7Q1326.7 -279.8 1312.7 -242.9Q1298.8 -206.1 1290.8 -177.2Q1282.7 -148.4 1279.5 -127.2Q1276.4 -106 1276.4 -90.8Q1276.4 -63 1284.9 -52.2Q1293.5 -41.5 1308.1 -41.5Q1323.2 -41.5 1337.2 -49.3Q1351.1 -57.1 1364 -69.3Q1377 -81.5 1388.4 -97.2Q1399.9 -112.8 1409.9 -128.4Q1419.9 -144 1428.2 -158.2Q1436.5 -172.4 1442.9 -182.1L1460.4 -168.5Q1455.1 -159.7 1447 -145.3Q1439 -130.9 1428.7 -113.8Q1418.5 -96.7 1405.3 -79.3Q1392.1 -62 1376.2 -47.9Q1360.4 -33.7 1341.1 -24.7Q1321.8 -15.6 1299.3 -15.6Q1288.6 -15.6 1276.6 -18.6Q1264.6 -21.5 1254.4 -28.8Q1244.1 -36.1 1236.3 -49.1Q1228.5 -62 1226.1 -82Q1189.5 -42.5 1154.8 -22.2Q1120.1 -2 1089.4 -2Q1073.7 -2 1054.9 -7.3Q1036.1 -12.7 1019.5 -25.9Q1002.9 -39.1 991.7 -60.8Q980.5 -82.5 980.5 -114.7Q980.5 -150.9 991.7 -183.6Q1002.9 -216.3 1022 -244.4Q1041 -272.5 1065.7 -295.2Q1090.3 -317.9 1117.2 -333.7Q1144 -349.6 1171.1 -358.4Q1198.2 -367.2 1222.2 -367.2Q1253.9 -367.2 1272 -359.4Q1290 -351.6 1299.3 -343.8Q1306.2 -357.4 1317.9 -378.7Q1329.6 -399.9 1345.2 -426Q1360.8 -452.1 1379.9 -481.7Q1398.9 -511.2 1420.4 -541.3Q1441.9 -571.3 1465.6 -600.6Q1489.3 -629.9 1513.7 -655.3Z M1225.6 -118.7Q1228 -154.8 1242.4 -203.9Q1256.8 -252.9 1286.6 -316.9Q1279.8 -327.1 1267.3 -332.8Q1254.9 -338.4 1239.3 -338.4Q1215.3 -338.4 1190.7 -328.6Q1166 -318.8 1143.3 -302.2Q1120.6 -285.6 1100.6 -262.9Q1080.6 -240.2 1065.7 -214.4Q1050.8 -188.5 1042.2 -160.4Q1033.7 -132.3 1033.7 -105Q1033.7 -68.4 1049.1 -47.9Q1064.5 -27.3 1090.3 -27.3Q1102.5 -27.3 1117.2 -32.2Q1131.8 -37.1 1149.2 -48.1Q1166.5 -59.1 1185.5 -76.4Q1204.6 -93.8 1225.6 -118.7Z M1570.8 -324.7Q1564.5 -312 1553 -291.3Q1541.5 -270.5 1528.3 -245.8Q1515.1 -221.2 1501.5 -194.1Q1487.8 -167 1476.8 -141.4Q1465.8 -115.7 1459 -93.3Q1452.1 -70.8 1452.1 -55.2Q1452.1 -41 1458 -35.9Q1463.9 -30.8 1474.6 -30.8Q1494.6 -30.8 1513.7 -43.9Q1532.7 -57.1 1551.5 -78.4Q1570.3 -99.6 1588.4 -127Q1606.4 -154.3 1624.5 -182.1L1642.1 -168.5Q1627.9 -143.1 1610.1 -114.3Q1592.3 -85.4 1570.3 -60.8Q1548.3 -36.1 1522 -20Q1495.6 -3.9 1464.4 -3.9Q1435.1 -3.9 1419.4 -21.5Q1403.8 -39.1 1403.8 -66.9Q1403.8 -99.6 1418.9 -135.3Q1434.1 -170.9 1456.8 -205.8Q1479.5 -240.7 1506.1 -272.9Q1532.7 -305.2 1555.2 -331.5Z M1662.1 -433.1Q1662.1 -423.3 1657.2 -412.8Q1652.3 -402.3 1644.8 -394Q1637.2 -385.7 1627.9 -380.4Q1618.7 -375 1609.4 -375Q1601.1 -375 1596.7 -381.1Q1592.3 -387.2 1592.3 -396Q1592.3 -403.8 1595.2 -414.6Q1598.1 -425.3 1604 -434.8Q1609.9 -444.3 1618.2 -451.2Q1626.5 -458 1637.2 -458Q1647.5 -458 1654.8 -450.2Q1662.1 -442.4 1662.1 -433.1Z M1661.6 -111.3Q1660.6 -105.5 1660.2 -99.6Q1659.7 -93.8 1659.7 -87.9Q1659.7 -70.3 1664.8 -54.4Q1669.9 -38.6 1679.9 -26.6Q1689.9 -14.6 1704.8 -7.8Q1719.7 -1 1738.8 -1Q1802.7 -1 1862.3 -44.4Q1921.9 -87.9 1981 -182.1L1997.6 -167.5Q1965.3 -113.8 1932.1 -76.9Q1898.9 -40 1866 -17.1Q1833 5.9 1801.3 16.1Q1769.5 26.4 1740.7 26.4Q1719.7 26.4 1696.3 20.5Q1672.9 14.6 1653.1 1Q1633.3 -12.7 1620.4 -35.6Q1607.4 -58.6 1607.4 -92.8Q1607.4 -129.4 1619.9 -163.3Q1632.3 -197.3 1652.3 -226.6Q1672.4 -255.9 1698.2 -280Q1724.1 -304.2 1750.7 -321.3Q1777.3 -338.4 1802.7 -347.9Q1828.1 -357.4 1847.7 -357.4Q1860.4 -357.4 1873.5 -353.5Q1886.7 -349.6 1897.2 -341.3Q1907.7 -333 1914.3 -319.3Q1920.9 -305.7 1920.9 -286.6Q1920.9 -260.7 1908.9 -238Q1897 -215.3 1877 -196Q1856.9 -176.8 1830.6 -161.4Q1804.2 -146 1775.4 -135.3Q1746.6 -124.5 1717.3 -118.2Q1688 -111.8 1661.6 -111.3Z M1665.5 -132.3Q1698.2 -135.7 1727.1 -146Q1755.9 -156.2 1779.8 -171.1Q1803.7 -186 1822.5 -203.6Q1841.3 -221.2 1854 -239.3Q1866.7 -257.3 1873.5 -273.9Q1880.4 -290.5 1880.4 -303.7Q1880.4 -316.9 1873.3 -324.7Q1866.2 -332.5 1856.4 -332.5Q1835 -332.5 1808.1 -317.1Q1781.2 -301.8 1754.4 -274.7Q1727.5 -247.6 1703.9 -210.9Q1680.2 -174.3 1665.5 -132.3Z';
  const ACEITUNA = 'M-136 0A136 210 0 1 0 136 0A136 210 0 1 0 -136 0ZM-58 -128A58 37 0 1 0 58 -128A58 37 0 1 0 -58 -128ZM-28 -128A28 14 0 1 0 28 -128A28 14 0 1 0 -28 -128Z';
  const TRAZOS = [
    [93,-225,19,103,-233,19,112,-240,20,122,-247,20,131,-255,20,140,-263,20,149,-271,20,158,-280,20,166,-288,20,175,-297,20,183,-306,20,191,-315,21,200,-323,21,207,-333,21,215,-342,21,223,-351,21,231,-360,21,238,-370,21,246,-379,21,253,-389,21,260,-399,21,268,-408,21,275,-418,21,282,-428,21,289,-438,21,296,-448,21,302,-458,21,309,-468,21,316,-478,21,322,-488,21,328,-499,21,334,-509,21,340,-520,21,346,-530,21,351,-541,21,357,-552,21,363,-563,21,368,-573,21,373,-585,20,377,-596,20,382,-607,20,386,-618,20,390,-630,20,394,-641,20,396,-653,20,399,-665,20,400,-677,21,401,-689,21,399,-701,21,395,-712,20,386,-720,20,374,-723,20,362,-724,20,350,-722,21,339,-718,22,328,-713,22,318,-706,23,309,-698,23,300,-690,23,291,-682,24,283,-673,24,275,-663,24,268,-654,24,260,-644,25,253,-635,25,246,-625,25,240,-614,26,233,-604,26,227,-594,26,221,-584,27,214,-573,27,208,-563,27,203,-552,28,197,-541,28,191,-531,28,186,-520,29,180,-509,29,175,-499,29,169,-488,30,164,-477,30,159,-466,30,154,-455,31,149,-444,31,144,-433,31,138,-422,32,134,-411,32,129,-400,32,124,-389,32,119,-378,32,113,-367,33,109,-356,33,104,-345,33,99,-334,34,94,-322,34,90,-311,34,85,-300,34,80,-289,34,76,-278,33,71,-267,33,68,-255,32,65,-243,32,62,-232,33,55,-222,33,48,-212,34,44,-201,35,39,-189,35,34,-178,35,29,-167,35,25,-156,35,20,-145,35,15,-134,35,10,-123,35,2,-114,36,-7,-106,36,-11,-95,35,-13,-83,33,-15,-71,33,-17,-59,33,-19,-47,33,-23,-36,33,-29,-26,34,-34,-15,35,-39,-4,35,-44,7,35,-48,19,35,-53,30,35,-57,41,35,-61,52,35,-66,63,35,-71,75,35,-75,86,35,-80,97,35,-84,108,35,-89,120,35,-93,131,34,-98,142,35,-102,153,35,-107,164,35,-111,175,34,-116,187,35,-121,198,35,-125,209,35,-130,220,35,-134,231,34,-139,243,33,-143,254,30,-147,265,30,-152,277,30,-156,288,30,-161,299,30],
    [-30,-118,45,-24,-108,45,-7,-117,37,-9,-105,37,-11,-92,37,-13,-80,37,-15,-67,34,-17,-55,31,-19,-43,27,-15,-31,22,-6,-23,20,6,-19,19,18,-15,19,30,-13,19,43,-11,19,55,-11,19,68,-12,19,80,-14,19,92,-17,19,104,-21,19,116,-26,18,127,-31,18,138,-37,18,149,-43,18,159,-51,18,169,-58,18,179,-66,18,188,-75,18,197,-83,18,206,-92,18,215,-102,19,223,-111,19,231,-121,19,239,-131,19,246,-141,19,253,-151,18,260,-161,18,267,-172,18],
    [439,-331,15,428,-326,15,417,-322,17,406,-316,19,397,-308,21,387,-300,23,378,-292,24,369,-284,25,361,-276,26,352,-267,27,344,-258,28,336,-248,29,328,-239,29,321,-229,30,314,-219,31,307,-209,31,301,-199,32,295,-188,32,289,-177,33,284,-166,33,279,-155,33,275,-144,34,271,-132,34,268,-120,34,266,-108,34,264,-96,33,264,-84,32,265,-72,30,267,-60,29,270,-48,28,274,-36,27,279,-26,25,287,-16,24,296,-8,23,306,-2,22,318,2,21,330,4,20,342,4,19,354,3,19,366,2,19,378,-1,19,389,-5,19,401,-10,19,412,-15,19,422,-21,19,432,-28,19,442,-35,19,451,-43,19,460,-52,19,469,-60,20,477,-69,20,485,-79,20,493,-88,19,500,-98,19,507,-108,18,512,-119,18,521,-127,17,527,-138,17,531,-149,18,536,-160,18,540,-172,19,544,-183,19,548,-195,19,551,-206,19,554,-218,19,556,-230,19,558,-242,19,558,-255,19,559,-267,19,558,-279,19,557,-291,19,555,-303,19,551,-315,19,546,-326,19,539,-336,19,529,-343,19,518,-346,18,506,-346,18,494,-342,18,484,-334,18,476,-325,18,470,-315,18,465,-304,18,461,-292,19,459,-280,19,457,-268,19,456,-256,19,456,-244,19,457,-232,19,459,-220,19,461,-208,19,464,-196,19,468,-184,19,473,-173,19,479,-162,19,485,-152,19,493,-143,18,503,-135,18,513,-129,18,524,-124,18,536,-122,18,549,-122,18,561,-124,17,573,-126,17,584,-130,17,595,-136,17,605,-143,17,614,-151,16,622,-160,14,632,-167,12,641,-175,12],
    [876,-119,16,890,-120,16,904,-122,17,919,-123,17,933,-125,17,947,-129,17,959,-135,17,971,-144,16,981,-154,15,991,-164,13,1003,-171,11],
    [1287,-338,20,1276,-344,20,1264,-348,20,1252,-351,20,1240,-353,20,1228,-354,21,1215,-353,21,1203,-351,22,1191,-348,23,1179,-344,23,1168,-339,24,1156,-334,24,1145,-328,25,1135,-322,26,1124,-315,26,1114,-308,27,1105,-300,28,1095,-292,28,1086,-284,29,1078,-275,30,1069,-266,31,1061,-256,31,1054,-246,32,1047,-236,32,1040,-225,33,1034,-215,33,1029,-203,33,1024,-192,33,1019,-181,34,1015,-169,34,1012,-157,34,1009,-145,33,1008,-132,33,1007,-120,32,1008,-108,31,1009,-95,30,1011,-83,29,1015,-71,28,1019,-60,26,1025,-49,25,1033,-39,23,1042,-31,22,1052,-24,21,1064,-19,20,1076,-17,19,1088,-16,19,1101,-16,19,1113,-19,19,1125,-22,19,1136,-27,19,1147,-33,19,1158,-39,19,1168,-46,19,1178,-54,19,1187,-62,19,1196,-70,19,1205,-79,19,1214,-87,19,1224,-95,19],
    [1530,-651,15,1521,-642,15,1512,-634,17,1505,-625,19,1497,-615,21,1490,-605,22,1483,-595,23,1475,-585,24,1468,-576,25,1461,-565,25,1454,-556,26,1447,-546,26,1440,-535,27,1434,-525,27,1427,-515,27,1420,-505,28,1414,-495,28,1407,-484,29,1400,-474,29,1394,-464,29,1388,-453,29,1382,-443,30,1375,-432,30,1369,-421,30,1363,-411,30,1357,-400,31,1351,-390,31,1345,-379,31,1339,-368,32,1334,-357,32,1329,-346,32,1323,-335,31,1317,-325,31,1310,-315,31,1307,-303,31,1304,-292,32,1299,-280,32,1294,-269,33,1290,-258,33,1285,-246,33,1281,-235,33,1277,-224,33,1273,-212,33,1269,-200,33,1266,-189,33,1262,-177,33,1260,-165,33,1257,-153,33,1255,-141,33,1253,-129,33,1252,-117,32,1251,-105,31,1252,-92,30,1254,-80,29,1256,-68,27,1260,-57,26,1266,-46,24,1275,-37,22,1285,-32,21,1297,-30,20,1310,-31,19,1322,-32,18,1333,-36,18,1344,-41,19,1355,-47,19,1365,-55,19,1374,-63,19,1382,-72,19,1390,-81,19,1398,-91,19,1405,-100,19,1412,-111,19,1419,-121,19],
    [1565,-330,14,1558,-320,14,1550,-310,15,1543,-300,17,1536,-290,19,1530,-279,20,1523,-269,21,1516,-259,22,1509,-249,24,1503,-238,25,1496,-228,26,1489,-217,27,1483,-207,28,1477,-196,28,1471,-186,29,1465,-175,30,1460,-164,31,1454,-153,31,1449,-141,32,1444,-130,32,1440,-119,32,1436,-107,32,1432,-95,32,1430,-83,31,1429,-71,29,1431,-59,27,1433,-47,26,1437,-35,24,1445,-25,22,1456,-20,21,1468,-19,20,1480,-20,19,1492,-22,19,1504,-26,19,1515,-31,19,1525,-38,19,1535,-45,19,1544,-53,20,1553,-62,20,1561,-71,20,1569,-81,20,1577,-90,20,1584,-100,20,1591,-110,19,1598,-120,19,1605,-131,19,1611,-141,18,1618,-152,17,1624,-162,15,1629,-174,15],
    [1665,-122,17,1677,-123,17,1689,-125,17,1701,-127,18,1713,-130,18,1725,-133,18,1737,-136,19,1748,-140,19,1760,-145,20,1771,-150,20,1782,-155,21,1793,-160,22,1803,-166,23,1814,-173,24,1824,-180,24,1834,-187,25,1843,-195,26,1852,-203,27,1861,-212,28,1869,-221,29,1876,-231,29,1883,-241,29,1889,-252,29,1894,-263,29,1897,-275,27,1899,-287,25,1898,-299,23,1895,-311,22,1892,-323,20,1885,-333,19,1875,-340,19,1864,-344,18,1852,-345,19,1839,-345,19,1827,-342,20,1816,-338,20,1805,-334,21,1794,-328,22,1783,-322,22,1773,-316,23,1763,-309,24,1753,-301,25,1744,-293,25,1734,-285,26,1726,-277,27,1717,-268,28,1709,-259,29,1701,-250,30,1693,-241,30,1686,-231,31,1679,-221,32,1672,-210,32,1666,-200,32,1660,-189,33,1654,-178,33,1649,-167,33,1645,-156,32,1642,-144,32,1639,-132,32,1636,-120,32,1635,-108,32,1634,-96,32,1635,-84,31,1636,-72,31,1639,-60,30,1643,-48,29,1648,-37,28,1654,-27,26,1662,-17,25,1671,-9,24,1681,-2,22,1692,3,21,1704,7,21,1716,9,20,1728,11,20,1740,12,20,1752,11,20,1765,10,20,1777,8,20,1788,5,20,1800,1,20,1812,-3,19,1823,-7,19,1834,-13,19,1845,-19,19,1855,-26,19,1865,-32,19,1875,-40,19,1884,-48,19,1893,-56,19,1902,-64,19,1911,-73,19,1919,-82,19,1927,-91,19,1935,-100,19,1943,-110,18,1950,-119,18,1958,-129,18,1965,-139,18,1972,-149,17,1978,-159,16,1984,-170,15,1990,-181,15],
    [1640,-450,16,1633,-434,31,1626,-418,35,1619,-401,29,1612,-385,17],
  ];
  // El dibujo mide lo mismo que el viewBox de foodie.svg.
  const VX = -202, VY = -758, VW = 2220, VH = 1077;
  const ESCRIBIR = 1350, PAUSA = 45, CAIDA = 360, SUELTA = ESCRIBIR - 300, BAJAR = 560, ESPERA = 900;
  const CLAVE = 'entrada'; // progreso en ms, «escrito» o «fin»: sobrevive a una recarga, no a cerrar la app

  const guardar = (v) => { try { sessionStorage.setItem(CLAVE, v); } catch { /* se verá de nuevo */ } };
  let visto = null;
  try { visto = sessionStorage.getItem(CLAVE); } catch { /* sin memoria se ve siempre */ }
  if (visto === 'fin') return;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return guardar('fin');

  const caja = document.createElement('div');
  caja.id = 'intro';
  caja.setAttribute('aria-hidden', 'true');
  caja.innerHTML = '<i></i><div><canvas></canvas><canvas></canvas></div>';
  const [telon, logo] = caja.children, [lienzo, oliva] = logo.children;
  const mascara = document.createElement('canvas'), molde = document.createElement('canvas');
  const [c, o, m, t2] = [lienzo, oliva, mascara, molde].map((l) => l.getContext('2d'));
  if (!c || !t2 || !caja.animate) return;

  const tinta = new Path2D(TINTA), aceituna = new Path2D(ACEITUNA);
  const suave = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

  /* ---------- Trazos ---------- */

  // Cada trazo dura según lo que mide, y entre uno y otro el bolígrafo se levanta.
  const trazos = TRAZOS.map((p) => {
    const l = [0];
    for (let i = 3; i < p.length; i += 3) l.push(l.at(-1) + Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]));
    return { p, l, largo: l.at(-1), hecho: 0 };
  });
  const peso = (t) => t.largo ** .8; // los trazos cortos se escriben algo más despacio
  const total = trazos.reduce((s, t) => s + peso(t), 0), tiempo = ESCRIBIR - PAUSA * (trazos.length - 1);
  let en = 0;
  for (const t of trazos) { t.desde = en; t.dura = tiempo * peso(t) / total; en += t.dura + PAUSA; }

  // Añade a la máscara lo que el bolígrafo ha avanzado, con el grosor de cada punto.
  function avanzar(t, hasta) {
    const { p, l } = t;
    let i = 1;
    const z = [1e9, 1e9, -1e9, -1e9]; // zona tocada
    if (hasta <= t.hecho) return null;
    while (i < l.length - 1 && l[i] <= t.hecho) i++;
    for (; i < l.length && l[i - 1] < hasta; i++) {
      const k = i * 3, d = l[i] - l[i - 1] || 1, a = Math.max(0, (t.hecho - l[i - 1]) / d), b = Math.min(1, (hasta - l[i - 1]) / d);
      const en = (f, n) => p[k - 3 + n] + (p[k + n] - p[k - 3 + n]) * f;
      m.lineWidth = en(b, 2) * 2;
      m.beginPath();
      m.moveTo(en(a, 0), en(a, 1));
      m.lineTo(en(b, 0) + .01, en(b, 1));
      m.stroke();
      for (const f of [a, b]) {
        const x = en(f, 0), y = en(f, 1), g = en(b, 2) + 6;
        z[0] = Math.min(z[0], x - g); z[1] = Math.min(z[1], y - g); z[2] = Math.max(z[2], x + g); z[3] = Math.max(z[3], y + g);
      }
    }
    t.hecho = hasta;
    return z;
  }

  /* ---------- Aceituna ---------- */

  // Cae mientras se escribe el final de la «e» y bota dos veces, con la misma gravedad en
  // todo el recorrido. rebote: parte de la velocidad que conserva. giro: grados que le
  // faltan, al empezar y al acabar cada vuelo, para su inclinación de siempre.
  const OX = 772, OY = -170, OA = 136, OB = 210, INCLINADA = 32;
  const vuelos = [{ v: 1, dura: CAIDA, giro: [-100, -26] }];
  for (const [rebote, giro] of [[.33, [-26, -5]], [.4, [-5, 0]]]) {
    const v = vuelos.at(-1).v * rebote;
    vuelos.push({ v, dura: 2 * v * CAIDA, giro });
  }
  const OLIVA = vuelos.reduce((s, v) => s + v.dura, 0);
  const APLASTA = .07, APLASTADA = 90;
  // De su centro al suelo: al girar, un óvalo se apoya más alto o más bajo.
  const apoyo = (g) => Math.hypot(OB * Math.cos(g * Math.PI / 180), OA * Math.sin(g * Math.PI / 180));

  // Altura sobre su sitio, giro y aplastamiento a los t ms de soltarla desde lo alto.
  function caer(t, lejos) {
    if (t >= OLIVA) return { alto: 0, giro: 0, k: 0 };
    let i = 0;
    while (i < vuelos.length - 1 && t >= vuelos[i].dura) t -= vuelos[i++].dura;
    const { v, dura, giro } = vuelos[i], s = t / CAIDA;
    return {
      alto: Math.max(0, lejos * (i ? 2 * v * s - s * s : 1 - s * s)),
      giro: giro[0] + (giro[1] - giro[0]) * t / dura,
      k: i && t < APLASTADA ? APLASTA * vuelos[i - 1].v * Math.sin(Math.PI * t / APLASTADA) : 0,
    };
  }

  /* ---------- Dibujo ---------- */

  // molde: la palabra entera. mascara: por dónde ha pasado el bolígrafo. lienzo: su cruce.
  // La aceituna va aparte, dibujada una vez en su inclinación final.
  let dpr, grande;
  function medir() {
    dpr = Math.min(3, devicePixelRatio || 1);
    const px = (v) => Math.round(v * dpr) / dpr, e = Math.min(innerWidth * .74, 340) / VW;
    grande = { e, x: px((innerWidth - VW * e) / 2), y: px(innerHeight * .45 - VH * e / 2) };
    const caber = (l, x, y, w, h) => {
      l.width = Math.ceil(w * dpr); l.height = Math.ceil(h * dpr);
      l.style.cssText = `left:${x}px;top:${y}px;width:${l.width / dpr}px;height:${l.height / dpr}px`;
    };
    for (const l of [lienzo, mascara, molde]) caber(l, 0, 0, VW * e, VH * e);
    for (const l of [m, t2]) l.setTransform(e * dpr, 0, 0, e * dpr, -VX * e * dpr, -VY * e * dpr);
    logo.style.cssText = `left:${grande.x}px;top:${grande.y}px`;
    m.lineCap = 'round';
    t2.fillStyle = '#1b211e';
    t2.fill(tinta);
    const lado = OB + 12, x = px((OX - lado - VX) * e), y = px((OY - lado - VY) * e);
    caber(oliva, x, y, 2 * lado * e, 2 * lado * e);
    // El centro de giro, donde está de verdad el centro de la aceituna.
    const cx = (OX - VX) * e - x, cy = (OY - VY) * e - y;
    oliva.style.transformOrigin = `${cx}px ${cy}px`;
    o.setTransform(e * dpr, 0, 0, e * dpr, cx * dpr, cy * dpr);
    o.rotate(INCLINADA * Math.PI / 180);
    o.fillStyle = '#0f5c43';
    o.fill(aceituna, 'evenodd');
    oliva.style.visibility = 'hidden';
  }

  // Repinta solo la zona por la que acaba de pasar el bolígrafo.
  function pintar([x0, y0, x1, y1]) {
    const k = grande.e * dpr, x = Math.max(0, Math.floor((x0 - VX) * k)), y = Math.max(0, Math.floor((y0 - VY) * k));
    const w = Math.min(lienzo.width, Math.ceil((x1 - VX) * k)) - x, h = Math.min(lienzo.height, Math.ceil((y1 - VY) * k)) - y;
    if (w <= 0 || h <= 0) return;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.clearRect(x, y, w, h);
    c.drawImage(mascara, x, y, w, h, x, y, w, h);
    c.globalCompositeOperation = 'source-in';
    c.drawImage(molde, x, y, w, h, x, y, w, h);
    c.restore();
  }
  function entera() {
    c.clearRect(0, 0, lienzo.width, lienzo.height);
    c.drawImage(molde, 0, 0);
  }

  // La caída, calculada entera de antemano y entregada al móvil.
  const fotogramas = (dura, f) => {
    const n = Math.ceil(dura / 1000 * 120);
    return Array.from({ length: n + 1 }, (_, i) => f(i / n));
  };
  function soltar() {
    const { e, y } = grande, lejos = y / e + OY - VY + apoyo(INCLINADA) + 20;
    oliva.style.visibility = '';
    return oliva.animate(fotogramas(OLIVA, (t) => {
      const { alto, giro, k } = caer(t * OLIVA, lejos);
      // De fuera adentro: altura, aplastamiento contra el suelo (no hacia su centro) y giro.
      return { transform: `translateY(${(apoyo(INCLINADA) - alto) * e}px) scale(${1 + k * .6},${1 - k}) translateY(${-apoyo(INCLINADA + giro) * e}px) rotate(${giro}deg)` };
    }), { duration: OLIVA });
  }

  // Donde el navegador pinta foodie.svg dentro de su <img>.
  function destino() {
    const r = document.getElementById('logo').getBoundingClientRect(), e = Math.min(r.width / VW, r.height / VH);
    return { e, x: r.x + (r.width - VW * e) / 2, y: r.y + (r.height - VH * e) / 2 };
  }

  /* ---------- Guion ---------- */

  const quieto = visto === 'escrito'; // la página se ha recargado con el logo ya escrito
  let ms = Math.min(Number(visto) || 0, SUELTA), antes = 0, retraso = 0, fase = 'escribir', mapaListo = false, acabada = false, caida = null;
  let avisar, terminar;
  // app.js espera a esto para el trabajo pesado: así la escritura no da tirones.
  const escrito = new Promise((r) => { avisar = r; });
  const fin = new Promise((r) => { terminar = r; });
  window.entrada = { escrito, fin, mapa() { mapaListo = true; bajar(); } };

  function acabar() {
    if (acabada) return;
    acabada = true;
    guardar('fin');
    avisar();
    clearTimeout(tope);
    document.documentElement.classList.remove('entrando');
    caja.remove();
    terminar();
  }
  // Sin sitio al que bajar (toque, o un panel encima del mapa), se desvanece.
  function desvanecer(dura) {
    if (acabada || fase === 'fuera') return;
    fase = 'fuera';
    avisar();
    guardar('fin');
    document.documentElement.classList.remove('entrando');
    caja.style.pointerEvents = 'none';
    caja.style.transition = `opacity ${dura}ms`;
    caja.style.opacity = 0;
    setTimeout(acabar, dura + 30);
  }
  const logoALaVista = () => {
    const l = document.getElementById('logo');
    return l && !l.closest('[inert]') && !l.classList.contains('off') && ![...document.querySelectorAll('.sheet')].some((s) => !s.hidden);
  };

  function paso(ahora) {
    if (acabada || fase !== 'escribir') return;
    // Un fotograma lento frena la escritura en vez de saltarse un trozo. Pero si el móvil va
    // muy justo y ya se ha retrasado medio segundo, se acelera: la entrada no puede eternizarse.
    const real = antes ? ahora - antes : 0, dt = Math.min(retraso > 500 ? 90 : 34, real);
    retraso += real - dt;
    antes = ahora;
    ms += dt;
    for (const t of trazos) {
      const zona = ms > t.desde && t.hecho < t.largo && avanzar(t, t.largo * suaveTrazo(Math.min(1, (ms - t.desde) / t.dura)));
      if (zona) pintar(zona);
    }
    if (ms >= SUELTA && !caida) {
      caida = soltar();
      caida.onfinish = escribirHecho;
    }
    if (ms >= ESCRIBIR) return entera();
    requestAnimationFrame(paso);
  }

  function escribirHecho() {
    if (acabada || fase !== 'escribir') return;
    fase = 'esperar';
    performance.mark('entrada-escrito');
    guardar('escrito');
    entera();
    avisar();
    // El mapa se monta con el logo quieto. Si tarda, se sigue sin él.
    setTimeout(() => { mapaListo = true; bajar(); }, ESPERA);
  }

  function bajar() {
    if (acabada || fase !== 'esperar' || !mapaListo) return;
    if (!logoALaVista()) return desvanecer(300);
    fase = 'bajar';
    const a = grande, b = destino(), opciones = { duration: BAJAR, fill: 'forwards' };
    telon.animate([{ opacity: 1 }, { opacity: 0, offset: .8 }, { opacity: 0 }], opciones);
    logo.animate(fotogramas(BAJAR, (t) => {
      // El tamaño cambia en proporción, para que no parezca que frena al final.
      const f = suave(t), e = a.e * (b.e / a.e) ** f, g = (a.e - e) / (a.e - b.e);
      return { transform: `translate(${(b.x - a.x) * g}px,${(b.y - a.y) * f}px) scale(${e / a.e})` };
    }), opciones).onfinish = () => desvanecer(120); // sobre el logo de verdad, ya en su sitio
  }
  const suaveTrazo = (t) => t + .1 * Math.sin(2 * Math.PI * t) * -1; // arranca y frena un poco

  document.documentElement.classList.add('entrando');
  document.body.append(caja);
  medir();
  if (quieto) { entera(); oliva.style.visibility = ''; }
  caja.addEventListener('pointerdown', () => desvanecer(220));
  // Pase lo que pase, a los siete segundos la app queda a la vista.
  const tope = setTimeout(acabar, 7000);
  addEventListener('pagehide', () => { if (!acabada && fase === 'escribir') guardar(String(Math.round(ms))); });
  // Al abrir, el móvil va cargado: se empieza cuando ya da dos fotogramas seguidos a tiempo.
  let previo = 0, buenos = 0;
  const limite = performance.now() + 900;
  const calma = (ahora) => {
    buenos = previo && ahora - previo < 24 ? buenos + 1 : 0;
    previo = ahora;
    if (buenos < 2 && performance.now() < limite) return requestAnimationFrame(calma);
    if (quieto) return escribirHecho();
    performance.mark('entrada-escribe'); // marcas para medir la fluidez
    requestAnimationFrame(paso);
  };
  let empezada = false;
  const empezar = () => { if (!empezada) { empezada = true; requestAnimationFrame(calma); } };
  addEventListener('DOMContentLoaded', empezar);
  setTimeout(empezar, 700);
})();

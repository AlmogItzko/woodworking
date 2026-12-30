/* Lightweight CSS-3D wood models + build simulation. No libraries. */
(function () {
  'use strict';

  var GRAIN = 'repeating-linear-gradient(90deg, rgba(60,30,10,0.10) 0 1px, transparent 1px 7px)';
  var T = {
    wood:  { top: '#DDA770', front: '#BC7C48', side: '#925730', grain: true },
    dark:  { top: '#B98258', front: '#9A6237', side: '#744525', grain: true },
    metal: { top: '#C3CCD5', front: '#98A3AE', side: '#727D88' },
    soil:  { top: '#5F7D3B', front: '#4C6530', side: '#3C5026' },
    wall:  { top: '#2A3B4D', front: '#1C2B3B', side: '#16222F' },
    burn:  { top: '#4A2C17', front: '#4A2C17', side: '#3A2212' }
  };

  // part: [x, y, z, w, h, d, tone, step, [fromX, fromY, fromZ], delay]
  function P(x, y, z, w, h, d, tone, step, from, delay) {
    return { x: x, y: y, z: z, w: w, h: h, d: d, t: T[tone], s: step, f: from || [0, -280, 0], dl: delay || 0 };
  }

  var MODELS = {
    bench: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מציבים את הרגליים", "חותכים ארבע רגליים לאורך ומסמנים את החיבורים."], ["מחברים את הדפנות", "מדביקים ומבריגים כל דופן בין זוג רגליים."], ["מוסיפים חזית וגב", "סוגרים את הארגז בלוחות הארוכים ובודקים שהוא ישר."], ["מתקינים את רצפת האחסון", "מניחים את לוח הרצפה על הסרגלים הפנימיים."], ["מניחים את דקי המכסה", "מרווחים את הדקים באופן שווה ומחברים לפס הציר."], ["שימון וגימור", "שתי שכבות שמן לחוץ, והספסל מוכן למרפסת."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Set out the legs', 'Cut the four legs to length and mark the joints.'],
        ['Join the side panels', 'Glue and screw each side panel between a pair of legs.'],
        ['Add front and back', 'Close the box with the long panels and check it is square.'],
        ['Fit the storage floor', 'Drop the floor board onto the inner cleats.'],
        ['Lay the lid slats', 'Space the slats evenly and fix them to the hinge rail.'],
        ['Oil and finish', 'Two coats of outdoor oil, and it is ready for the balcony.']
      ],
      parts: [
        P(-170, 0, -52, 20, 120, 20, 'dark', 1, null, 0), P(170, 0, -52, 20, 120, 20, 'dark', 1, null, .12),
        P(-170, 0, 52, 20, 120, 20, 'dark', 1, null, .24), P(170, 0, 52, 20, 120, 20, 'dark', 1, null, .36),
        P(-164, 0, 0, 8, 80, 104, 'wood', 2, [-280, 0, 0]), P(164, 0, 0, 8, 80, 104, 'wood', 2, [280, 0, 0], .15),
        P(0, 0, 56, 320, 80, 8, 'wood', 3, [0, 0, 300]), P(0, 0, -56, 320, 80, 8, 'wood', 3, [0, 0, -300], .15),
        P(0, 34, 0, 312, 6, 96, 'dark', 4, [0, -260, 0]),
        P(0, -66, -42, 380, 12, 38, 'wood', 5), P(0, -66, 0, 380, 12, 38, 'wood', 5, null, .18), P(0, -66, 42, 380, 12, 38, 'wood', 5, null, .36)
      ]
    },
    table: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["תולים את הווים", "תולים את ווי הפלדה על המעקה ומפלסים אותם."], ["מתקינים את הזרועות המתקפלות", "מבריגים את שתי הזרועות לווים ובודקים שהן נעות בחופשיות."], ["מוסיפים את הסינר הקדמי", "הסינר מחזק את המשטח ומסתיר את הצירים."], ["מחברים את המשטח", "ממרכזים, קודחים מראש ומבריגים מלמטה."], ["שימון וגימור", "אוטמים את קצוות העץ פעמיים. סיימנו."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Mount the rail hooks', 'Hang the steel hooks on the railing and level them.'],
        ['Fit the folding brackets', 'Screw the two brackets to the hooks; check they swing freely.'],
        ['Add the front skirt', 'The skirt stiffens the top and hides the hinges.'],
        ['Fix the tabletop', 'Centre the top, pre-drill and screw from below.'],
        ['Oil and finish', 'Seal the end grain twice. Done.']
      ],
      parts: [
        P(0, -44, -56, 290, 10, 10, 'metal', 1, [0, -240, 0]), P(-140, 20, -56, 8, 120, 8, 'metal', 1, [0, -240, 0], .12), P(140, 20, -56, 8, 120, 8, 'metal', 1, [0, -240, 0], .24),
        P(-90, 20, -40, 12, 90, 12, 'dark', 2, [-240, 0, 0]), P(90, 20, -40, 12, 90, 12, 'dark', 2, [240, 0, 0], .12),
        P(0, -12, 44, 210, 26, 8, 'dark', 3, [0, 0, 260]),
        P(0, -30, 0, 230, 12, 96, 'wood', 4, [0, -260, 0])
      ]
    },
    planter: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["חותכים את הרגליים", "ארבע רגליים באותו אורך. מהדקים יחד וחותכים פעם אחת."], ["לוחות חזית וגב", "מבריגים את הלוחות הארוכים לרגליים, בקו אחד עם החלק העליון."], ["סוגרים את הצדדים", "מוסיפים את הלוחות הקצרים ובודקים שהארגז ישר."], ["ריפוד ומילוי", "מרפדים ביריעה גינונית וממלאים באדמה."], ["שימון וגימור", "משמנים רק מבחוץ, ושותלים."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Cut the legs', 'Four legs, all the same length. Clamp them together and cut once.'],
        ['Front and back boards', 'Screw the long boards to the legs, flush at the top.'],
        ['Close the sides', 'Add the short boards and check the box is square.'],
        ['Line and fill', 'Line with landscape fabric and fill with soil.'],
        ['Oil and finish', 'Oil the outside only. Plant the herbs.']
      ],
      parts: [
        P(-82, 0, -42, 14, 140, 14, 'dark', 1), P(82, 0, -42, 14, 140, 14, 'dark', 1, null, .12), P(-82, 0, 42, 14, 140, 14, 'dark', 1, null, .24), P(82, 0, 42, 14, 140, 14, 'dark', 1, null, .36),
        P(0, -30, 44, 170, 60, 8, 'wood', 2, [0, 0, 260]), P(0, -30, -44, 170, 60, 8, 'wood', 2, [0, 0, -260], .15),
        P(-86, -30, 0, 8, 60, 88, 'wood', 3, [-260, 0, 0]), P(86, -30, 0, 8, 60, 88, 'wood', 3, [260, 0, 0], .15),
        P(0, -56, 0, 160, 4, 80, 'soil', 4, [0, -200, 0])
      ]
    },
    pergola: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מעמידים את העמודים", "מציבים ארבעה עמודים בבסיסים ומקבעים אותם בפלס."], ["מרימים את הקורות", "שתי קורות מעל העמודים, מוברגות לכל העובי."], ["מניחים את הרעפים", "מרווחים את הקורות הרוחביות באופן שווה."], ["שימון וגימור", "משמנים הכול, ומוסיפים רשת צל או צמחייה."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Stand the posts', 'Set the four posts in post bases and brace them plumb.'],
        ['Lift the beams', 'Two beams on top of the posts, bolted through.'],
        ['Lay the rafters', 'Space the rafters evenly across the beams.'],
        ['Oil and finish', 'Oil everything, then add shade cloth or vines.']
      ],
      parts: (function () {
        var p = [
          P(-100, 0, -70, 12, 180, 12, 'dark', 1), P(100, 0, -70, 12, 180, 12, 'dark', 1, null, .12), P(-100, 0, 70, 12, 180, 12, 'dark', 1, null, .24), P(100, 0, 70, 12, 180, 12, 'dark', 1, null, .36),
          P(0, -84, -70, 236, 12, 12, 'wood', 2, [0, -240, 0]), P(0, -84, 70, 236, 12, 12, 'wood', 2, [0, -240, 0], .15)
        ];
        for (var i = 0, x = -90; x <= 90; x += 30, i++) p.push(P(x, -94, 0, 10, 8, 176, 'wood', 3, [0, -240, 0], i * 0.1));
        return p;
      })()
    },
    stool: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["חותכים את הרגליים", "ארבע רגליים בזווית קלה, חתוכות יחד."], ["מוסיפים חיזוקים", "החיזוקים נועלים את הרגליים כך שהשרפרף לא מתנדנד."], ["מחברים את המושב", "מעגלים את הקצוות ומבריגים את המושב מלמטה."], ["שימון וגימור", "שמן־שעווה קשה שעומד בחיי המטבח."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Cut the legs', 'Four legs with a small splay, cut as a set.'],
        ['Add the stretchers', 'Stretchers lock the legs together so it never wobbles.'],
        ['Fix the seat', 'Round the edges, then screw the seat from below.'],
        ['Oil and finish', 'A hard-wax oil that stands up to kitchen life.']
      ],
      parts: [
        P(-70, 0, -50, 14, 110, 14, 'dark', 1), P(70, 0, -50, 14, 110, 14, 'dark', 1, null, .12), P(-70, 0, 50, 14, 110, 14, 'dark', 1, null, .24), P(70, 0, 50, 14, 110, 14, 'dark', 1, null, .36),
        P(0, 30, -50, 126, 10, 10, 'wood', 2, [0, 0, -240]), P(0, 30, 50, 126, 10, 10, 'wood', 2, [0, 0, 240], .12),
        P(-70, 30, 0, 10, 10, 86, 'wood', 2, [-240, 0, 0], .24), P(70, 30, 0, 10, 10, 86, 'wood', 2, [240, 0, 0], .36),
        P(0, -61, 0, 180, 12, 130, 'wood', 3, [0, -260, 0])
      ]
    },
    shelf: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מתקינים את הסרגל הנסתר", "מפלסים את הסרגל ומבריגים לדיבלים בקיר."], ["משחילים את המדף", "המדף המנוסר מחליק על הסרגל ומסתיר אותו."], ["שימון וגימור", "משמנים, נותנים לייבוש, ומעצבים."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Fix the hidden cleat', 'Level the cleat and screw it into wall plugs.'],
        ['Slide on the shelf', 'The routed shelf slides over the cleat and hides it.'],
        ['Oil and finish', 'Oil, let it cure, then style it.']
      ],
      parts: [
        P(0, -30, -40, 320, 200, 4, 'wall', 0),
        P(0, 0, -30, 220, 20, 12, 'dark', 1, [0, 0, 220]),
        P(0, 0, 0, 240, 16, 70, 'wood', 2, [0, 0, 260])
      ]
    },
    bed: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מעמידים את הרגליים", "ארבע רגליים קצרות מאלון, מסומנות לחיבורי הזנב."], ["מחברים את המסגרת", "שתי קורות צד ושתי קורות קצה, מודבקות ומוברגות לרגליים."], ["מוסיפים את ראש המיטה", "לוח רחב אחד, מוברג לרגליים בראש המיטה."], ["מניחים את הדקים", "דקים במרווחים שווים, כך שהמזרן נושם."], ["שימון וגימור", "שמן־שעווה בשתי שכבות. בלי תושבות מתכת ובלי חריקות."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Stand the legs', 'Four short oak legs, marked for the rail joints.'],
        ['Join the frame', 'Two side rails and two end rails, glued and screwed to the legs.'],
        ['Add the headboard', 'One wide board, screwed to the legs at the head end.'],
        ['Lay the slats', 'Evenly spaced slats so the mattress can breathe.'],
        ['Oil and finish', 'Two coats of hard-wax oil. No metal brackets, no squeaks.']
      ],
      parts: (function () {
        var p = [
          P(-190, 0, -150, 18, 50, 18, 'dark', 1), P(190, 0, -150, 18, 50, 18, 'dark', 1, null, .12), P(-190, 0, 150, 18, 50, 18, 'dark', 1, null, .24), P(190, 0, 150, 18, 50, 18, 'dark', 1, null, .36),
          P(0, -5, -150, 362, 22, 8, 'wood', 2, [0, 0, -280]), P(0, -5, 150, 362, 22, 8, 'wood', 2, [0, 0, 280], .12),
          P(-190, -5, 0, 8, 22, 284, 'wood', 2, [-280, 0, 0], .24), P(190, -5, 0, 8, 22, 284, 'wood', 2, [280, 0, 0], .36),
          P(-198, -50, 0, 10, 90, 318, 'dark', 3, [-280, 0, 0])
        ];
        for (var i = 0, x = -160; x <= 160; x += 40, i++) p.push(P(x, 2, 0, 20, 4, 284, 'wood', 4, [0, -240, 0], i * 0.08));
        return p;
      })()
    },
    nightstand: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["חותכים את הדפנות", "שתי דפנות באותו גובה, עם חריצים למדפים."], ["מדפים וגב", "מדף תחתון, מדף אמצעי ולוח גב שמיישר את הכול."], ["מחברים את המשטח", "המשטח בולט מעט מכל צד ומוברג מלמטה."], ["מכניסים את המגירה", "ארגז מגירה על מסילות בטריקה שקטה, וחזית מאלון כהה."], ["שימון וגימור", "שמן־שעווה, ומשייפים קלות בין השכבות."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Cut the sides', 'Two sides the same height, grooved for the shelves.'],
        ['Shelves and back', 'A bottom shelf, a middle shelf and a back panel that squares it all.'],
        ['Fix the top', 'The top overhangs a little on every side and is screwed from below.'],
        ['Fit the drawer', 'A drawer box on soft-close runners, with a dark oak front.'],
        ['Oil and finish', 'Hard-wax oil, with a light sanding between coats.']
      ],
      parts: [
        P(-50, 0, 0, 8, 110, 70, 'wood', 1, [-240, 0, 0]), P(50, 0, 0, 8, 110, 70, 'wood', 1, [240, 0, 0], .12),
        P(0, 46, 0, 92, 6, 66, 'wood', 2, [0, 220, 0]), P(0, -16, 0, 92, 6, 66, 'wood', 2, [0, 0, 240], .12), P(0, 0, -33, 92, 110, 4, 'dark', 2, [0, 0, -240], .24),
        P(0, -59, 0, 116, 8, 80, 'wood', 3, [0, -240, 0]),
        P(0, -36, 2, 86, 28, 62, 'wood', 4, [0, 0, 240]), P(0, -36, 35, 90, 32, 4, 'dark', 4, [0, 0, 260], .1)
      ]
    },
    screen: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מעמידים את העמודים", "שני עמודים לכל פאנל, בפלס ומחוזקים זמנית."], ["מוסיפים מסגרת", "פס עליון ופס תחתון סוגרים את המסגרת."], ["משחילים את הרפפות", "רפפות במרווחים שווים: חוסמות מבט ונותנות לרוח לעבור."], ["שימון וגימור", "שמן לחוץ משני הצדדים, ומחברים פאנל לפאנל."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Stand the posts', 'Two posts per panel, plumb and braced.'],
        ['Add the frame', 'A top rail and a bottom rail close the frame.'],
        ['Fit the slats', 'Evenly spaced slats block the view but let the breeze through.'],
        ['Oil and finish', 'Outdoor oil on both sides, then join panel to panel.']
      ],
      parts: (function () {
        var p = [
          P(-80, 0, 0, 12, 240, 12, 'dark', 1), P(80, 0, 0, 12, 240, 12, 'dark', 1, null, .12),
          P(0, -114, 0, 148, 12, 12, 'dark', 2, [0, -220, 0]), P(0, 114, 0, 148, 12, 12, 'dark', 2, [0, 220, 0], .12)
        ];
        for (var i = 0, y = -92; y <= 92; y += 23, i++) p.push(P(0, y, 0, 148, 14, 6, 'wood', 3, [-280, 0, 0], i * 0.08));
        return p;
      })()
    },
    coffee: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מעמידים את הרגליים", "ארבע רגליים מרובעות, חתוכות יחד לאותו אורך."], ["מחברים את הסינרים", "סינרים מסביב נועלים את הרגליים ומחזיקים את המשטח."], ["מוסיפים את המדף התחתון", "מדף פתוח לספרים ולשמיכות."], ["מניחים את המשטח", "שלושה לוחות מודבקים, עם מקום לתנועת העץ."], ["שימון וגימור", "שמן־שעווה שעומד בכוסות ובכפות רגליים."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Stand the legs', 'Four square legs, cut together to the same length.'],
        ['Join the aprons', 'Aprons all round lock the legs and carry the top.'],
        ['Add the lower shelf', 'An open shelf for books and blankets.'],
        ['Lay the top', 'Three boards glued up, with room for the wood to move.'],
        ['Oil and finish', 'A hard-wax oil that stands up to mugs and feet.']
      ],
      parts: [
        P(-120, 0, -58, 14, 80, 14, 'dark', 1), P(120, 0, -58, 14, 80, 14, 'dark', 1, null, .12), P(-120, 0, 58, 14, 80, 14, 'dark', 1, null, .24), P(120, 0, 58, 14, 80, 14, 'dark', 1, null, .36),
        P(0, -30, -58, 226, 16, 8, 'wood', 2, [0, 0, -260]), P(0, -30, 58, 226, 16, 8, 'wood', 2, [0, 0, 260], .12),
        P(-120, -30, 0, 8, 16, 102, 'wood', 2, [-260, 0, 0], .24), P(120, -30, 0, 8, 16, 102, 'wood', 2, [260, 0, 0], .36),
        P(0, 24, 0, 236, 6, 110, 'wood', 3, [0, 0, 260]),
        P(0, -43, -50, 270, 10, 48, 'wood', 4, [0, -240, 0]), P(0, -43, 0, 270, 10, 48, 'wood', 4, [0, -240, 0], .12), P(0, -43, 50, 270, 10, 48, 'wood', 4, [0, -240, 0], .24)
      ]
    },
    dining: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מעמידים את הרגליים", "ארבע רגליים עבות מאלון, מסומנות לחיבורי שקע ושן."], ["מחברים את הסינרים", "סינרים ארוכים וקצרים, מודבקים בחיבורי שקע ושן."], ["מדביקים את המשטח", "ארבעה לוחות רחבים, מיושרים ומודבקים למשטח אחד."], ["מוסיפים קצוות רוחב", "קצוות רוחב שומרים על המשטח ישר לאורך שנים."], ["שימון וגימור", "שלוש שכבות שמן. המשטח רק משתבח מכל ארוחה."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Stand the legs', 'Four thick oak legs, marked for mortise and tenon joints.'],
        ['Join the aprons', 'Long and short aprons, glued into the leg mortises.'],
        ['Glue up the top', 'Four wide boards, jointed and glued into one top.'],
        ['Add the breadboard ends', 'Breadboard ends keep the top flat for years.'],
        ['Oil and finish', 'Three coats of oil. The top gets better with every dinner.']
      ],
      parts: [
        P(-170, 0, -70, 18, 150, 18, 'dark', 1), P(170, 0, -70, 18, 150, 18, 'dark', 1, null, .12), P(-170, 0, 70, 18, 150, 18, 'dark', 1, null, .24), P(170, 0, 70, 18, 150, 18, 'dark', 1, null, .36),
        P(0, -62, -70, 322, 22, 8, 'wood', 2, [0, 0, -280]), P(0, -62, 70, 322, 22, 8, 'wood', 2, [0, 0, 280], .12),
        P(-170, -62, 0, 8, 22, 122, 'wood', 2, [-280, 0, 0], .24), P(170, -62, 0, 8, 22, 122, 'wood', 2, [280, 0, 0], .36),
        P(0, -79, -66, 400, 12, 44, 'wood', 3, [0, -260, 0]), P(0, -79, -22, 400, 12, 44, 'wood', 3, [0, -260, 0], .1), P(0, -79, 22, 400, 12, 44, 'wood', 3, [0, -260, 0], .2), P(0, -79, 66, 400, 12, 44, 'wood', 3, [0, -260, 0], .3),
        P(-206, -79, 0, 12, 12, 176, 'dark', 4, [-260, 0, 0]), P(206, -79, 0, 12, 12, 176, 'dark', 4, [260, 0, 0], .12)
      ]
    },
    board: {
      steps_he: [["השרטוט", "כל חלק במקומו, עוד לפני שחותכים. לחצו על \"הפעלה\" כדי לראות את הבנייה."], ["מדביקים את הפסים", "פסים בהירים וכהים לסירוגין, מודבקים ומהודקים ללילה."], ["מוסיפים רגליות", "ארבע רגליות קטנות, כך שקל להרים את הקרש מהשולחן."], ["חריטה", "חורטים שם, ברכה או \"שבת שלום\" במרכז הקרש."], ["שימון וגימור", "שמן מאכל ודונג. מחדשים פעם בחודש."]],
      steps: [
        ['The blueprint', 'Every part, in place before you cut. Press play to watch it built.'],
        ['Glue up the strips', 'Light and dark strips, alternating, glued and clamped overnight.'],
        ['Add the feet', 'Four small feet so the board is easy to lift off the table.'],
        ['Engrave', 'Engrave a name, a blessing or "Shabbat shalom" in the middle.'],
        ['Oil and finish', 'Food-safe oil and beeswax. Refresh it once a month.']
      ],
      parts: [
        P(0, 0, -56, 260, 14, 28, 'wood', 1, [0, -240, 0]), P(0, 0, -28, 260, 14, 28, 'dark', 1, [0, -240, 0], .1), P(0, 0, 0, 260, 14, 28, 'wood', 1, [0, -240, 0], .2),
        P(0, 0, 28, 260, 14, 28, 'dark', 1, [0, -240, 0], .3), P(0, 0, 56, 260, 14, 28, 'wood', 1, [0, -240, 0], .4),
        P(-110, 11, -50, 14, 8, 14, 'dark', 2, [0, 200, 0]), P(110, 11, -50, 14, 8, 14, 'dark', 2, [0, 200, 0], .1), P(-110, 11, 50, 14, 8, 14, 'dark', 2, [0, 200, 0], .2), P(110, 11, 50, 14, 8, 14, 'dark', 2, [0, 200, 0], .3),
        P(0, -9, 0, 110, 4, 22, 'burn', 3, [0, -200, 0])
      ]
    }
  };

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function addFaces(box, q, cls) {
    var w = q.w, h = q.h, d = q.d, t = q.t;
    var faces = [
      [w, h, 'translateZ(' + d / 2 + 'px)', t.front],
      [w, h, 'rotateY(180deg) translateZ(' + d / 2 + 'px)', t.front],
      [d, h, 'rotateY(90deg) translateZ(' + w / 2 + 'px)', t.side],
      [d, h, 'rotateY(-90deg) translateZ(' + w / 2 + 'px)', t.side],
      [w, d, 'rotateX(90deg) translateZ(' + h / 2 + 'px)', t.top],
      [w, d, 'rotateX(-90deg) translateZ(' + h / 2 + 'px)', t.side]
    ];
    var out = [];
    faces.forEach(function (f) {
      var e = el('div', cls, box);
      e.style.left = (-f[0] / 2) + 'px';
      e.style.top = (-f[1] / 2) + 'px';
      e.style.width = f[0] + 'px';
      e.style.height = f[1] + 'px';
      e.style.transform = f[2];
      if (cls === 'face') e.style.background = t.grain ? GRAIN + ', ' + f[3] : f[3];
      out.push(e);
    });
    return out;
  }

  function tf(x, y, z) { return 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)'; }

  function floorY(model) {
    return model.parts.reduce(function (m, q) { return Math.max(m, q.y + q.h / 2); }, 0);
  }

  /* Build the scene inside a .stage element.
     opts: { mode: 'static'|'sim'|'exploded', rig: 'rig-hero'|'rig-card'|'rig-ex', scale, grid } */
  function mount(stage, modelName, opts) {
    var model = MODELS[modelName];
    if (!model) return null;
    opts = opts || {};
    // hide only the 3D drawing: the stage also holds the parts counter (live) and the done link
    var origin = el('div', 'origin p3d', stage);
    origin.setAttribute('aria-hidden', 'true');
    var rig = el('div', opts.rig || 'rig-card', origin);
    var fy = floorY(model);

    if (opts.grid) {
      var g = el('div', 'floor', rig);
      g.style.cssText = 'left:-380px;top:-380px;width:760px;height:760px;transform:translate3d(0,' + (fy * (opts.scale || 1) + 1) + 'px,0) rotateX(90deg);' +
        'background-image:radial-gradient(circle,rgba(8,17,28,0) 30%,' + (opts.gridFade || '#08111C') + ' 68%),linear-gradient(rgba(147,164,184,0.22) 1px,transparent 1px),linear-gradient(90deg,rgba(147,164,184,0.22) 1px,transparent 1px);' +
        'background-size:100% 100%,38px 38px,38px 38px';
    }
    var sh = el('div', 'floor', rig);
    sh.style.cssText = 'left:-240px;top:-110px;width:480px;height:220px;transform:translate3d(0,' + (fy * (opts.scale || 1)) + 'px,0) rotateX(90deg);' +
      'background:radial-gradient(ellipse,rgba(0,0,0,0.55),rgba(0,0,0,0) 68%);transition:opacity .8s';

    var scaler = el('div', '', rig);
    var s = opts.scale || 1;
    scaler.style.transform = 'scale3d(' + s + ',' + s + ',' + s + ')';

    var parts = [], ghosts = [];
    model.parts.forEach(function (q) {
      if (opts.mode === 'sim' && q.s > 0) {
        var gbox = el('div', 'part', scaler);
        gbox.style.transform = tf(q.x, q.y, q.z);
        ghosts.push({ q: q, faces: addFaces(gbox, q, 'ghost') });
      }
      var box = el('div', 'part', scaler);
      var x = q.x, y = q.y, z = q.z;
      if (opts.mode === 'exploded' && q.s > 0) { x += q.f[0] * 0.42; y += q.f[1] * 0.42; z += q.f[2] * 0.42; }
      box.style.transform = tf(x, y, z);
      parts.push({ q: q, box: box, faces: addFaces(box, q, 'face') });
    });

    var HE = (document.documentElement.lang || '').indexOf('he') === 0;
    var STEPS = HE && model.steps_he ? model.steps_he : model.steps;
    var steps = STEPS.length - 1;
    function setStep(n) {
      parts.forEach(function (p) {
        var q = p.q, on = q.s <= n;
        p.box.style.transitionDelay = (on ? q.dl : 0) + 's';
        p.box.style.transform = on ? tf(q.x, q.y, q.z) : tf(q.x + q.f[0], q.y + q.f[1], q.z + q.f[2]);
        p.faces.forEach(function (f) { f.style.opacity = on ? 1 : 0; f.style.transitionDelay = (on ? q.dl : 0) + 's'; });
      });
      ghosts.forEach(function (g) { var on = g.q.s <= n; g.faces.forEach(function (f) { f.style.opacity = on ? 0 : 1; }); });
      sh.style.opacity = Math.min(1, n / 3);
    }
    if (opts.mode === 'sim') setStep(0);

    return {
      model: model, steps: steps, stepText: STEPS, setStep: setStep, rig: rig,
      partCount: model.parts.filter(function (q) { return q.s > 0; }).length,
      builtAt: function (n) { return model.parts.filter(function (q) { return q.s > 0 && q.s <= n; }).length; }
    };
  }

  /* Wire a build simulator. root contains [data-stage], [data-step-label], [data-step-title], [data-step-text],
     [data-prev], [data-play], [data-next], [data-restart], [data-segs], [data-parts], [data-done] */
  function simulator(root, modelName, opts) {
    opts = opts || {};
    var HE = (document.documentElement.lang || '').indexOf('he') === 0;
    var q = function (s) { return root.querySelector(s); };
    var scene = mount(q('[data-stage]'), modelName, { mode: 'sim', rig: 'rig-hero moving', scale: opts.scale || 1.2, grid: true });
    if (!scene) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var step = 0, playing = !reduce, hold = 0, N = scene.steps;
    var segs = q('[data-segs]');
    var segBtns = [];
    for (var i = 1; i <= N; i++) {
      (function (i) {
        var b = el('button', '', segs);
        b.type = 'button';
        b.setAttribute('aria-label', (HE ? 'מעבר לשלב ' : 'Go to step ') + i + ': ' + scene.stepText[i][0]);
        el('span', '', b);
        b.addEventListener('click', function () { playing = false; go(i); });
        segBtns.push(b);
      })(i);
    }
    function render() {
      scene.setStep(step);
      q('[data-step-label]').textContent = (HE ? 'שלב ' : 'STEP ') + step + ' / ' + N + (step === 0 ? (HE ? ' · שרטוט' : ' · BLUEPRINT') : '');
      q('[data-step-title]').textContent = scene.stepText[step][0];
      q('[data-step-text]').textContent = scene.stepText[step][1];
      q('[data-parts]').textContent = scene.builtAt(step) + ' / ' + scene.partCount + (HE ? ' חלקים' : ' parts');
      q('[data-play]').textContent = playing ? (HE ? 'השהיה' : 'Pause') : (HE ? 'הפעלה' : 'Play');
      segBtns.forEach(function (b, i) { b.classList.toggle('on', i + 1 <= step); });
      var d = q('[data-done]'); if (d) d.classList.toggle('show', step === N);
    }
    function go(n) { step = Math.max(0, Math.min(N, n)); hold = 0; render(); }
    q('[data-prev]').addEventListener('click', function () { playing = false; go(step - 1); });
    q('[data-next]').addEventListener('click', function () { playing = false; go(step + 1); });
    q('[data-restart]').addEventListener('click', function () { playing = true; go(0); });
    q('[data-play]').addEventListener('click', function () { playing = !playing; if (playing && step === N) step = 0; render(); });
    setInterval(function () {
      if (!playing || document.hidden || document.documentElement.classList.contains('a11y-motion')) return;
      if (step < N) go(step + 1);
      else if (hold < 2) hold++;
      else go(0);
    }, 1900);
    render();
  }

  window.Model3D = { MODELS: MODELS, mount: mount, simulator: simulator };
})();

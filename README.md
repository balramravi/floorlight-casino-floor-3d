# Floorlight

A casino you can explore in the browser. Open the building to see two floors, where slots, tables, tickets and guests share one live 3D map, so a floor manager can see what needs attention, send someone, and follow the job until it is done.

**[See it live](https://balramravi.github.io/floorlight-casino-floor-3d/)** or [take the guided tour](https://balramravi.github.io/floorlight-casino-floor-3d/demo.html?tour).

![The Juniper casino and hotel at night, seen from the street](images/floor-night.jpg)

![The building opened up to show both floors](images/floor-day.jpg)

This is an independent design concept. The casino, guests, staff, games and figures are all invented, and nothing connects to a real system.

## Run it yourself

Download the project, then open `index.html` for the landing page, or `demo.html` for the live floor. Add `?tour` to `demo.html` for a guided tour. There is nothing to install, but you need to be online because Three.js and the fonts load from the web.

## Try this

- Send Megan to the hand-paid jackpot at S-058, then follow each next job until the floor is clear
- Start outside, then click the building to open it up
- See both floors in the building view, then send Megan by elevator to the jackpot on floor 2
- Click any machine, table or kiosk to see it on its own in 3D
- Follow one ticket from print to payment under Tickets and cash
- See one guest's evening under Guests
- Switch to night lighting

## What is inside

| File | What it does |
|---|---|
| `js/data.js` | The simulated casino |
| `js/models.js` | Machines, tables and materials, drawn in code |
| `js/people.js` | Draws and animates the crowd |
| `js/people-data.js` | The 23 people and their movements |
| `js/outside.js` | The building from the street |
| `js/scene.js` | Building, lighting, camera and routes |
| `js/ui.js` | Panels, search, alerts and tour |

## Credits

- [Three.js](https://threejs.org), MIT licence
- People and animations from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence. The notice is in `js/people-data-notice.txt` and covers only those files
- Fonts: Bodoni Moda and Instrument Sans, from Google Fonts



create a fruit slicer game where you build  a custom katana and complete levels of fruit slicing, choose a guard, a blade mateirial, a handle, a sheath and other parts of the katana. more katana parts can be unlocked through completing levels or finding them inside fruits that you slice. katana part rarities go from common, uncommon, rare, epic, legendary, mythical. Legendary grade and above parts add special abbillities to your katana, passive or manually triggered. some fruits may have high health, while others have special defences like shields, or spikes that shoot out towards you. game play and storyline goes like this: you are a samurai and you are journeying to a mythical katana blade (later on you go to find a mythical of every katana part), the path is blocked by a gruop of agressive fruits and you have to slice them in half to get through. it is 2D and you are a charachter holding your custom katana that you make at the start, controls are LEFT CLICK slice, WASD move, RIGHT CLICK special power, HOLD RIGHT CLICK AND SCROLL change special power, SPACE jump, E change katana parts, SHIFT parry. with these controls you fight your way through hords of fruits by slicing them, temporary power ups come from defeating certain fruits you can gain more health bars by defeating 10 levels, each level ends with a boss fight. some katana parts are essential to move forward in the game e.g. a dashing and slice handle is required to cross a cavern, a flame guard is required to walk through a molten lava lake. make special powers that are non passive have cool downs depending on the strength of it, when using powers a special custom animation for each power plays and does the effect of the power make a lot of cut scenes, most of them skipable unless there is something important, a lot of special animations when you do something. use a retro pixel style with a health bar at the bottom of the screen, enemies who have been damaged show the ammount of health through a bar above their heads, the name of your character that you type at the start is shown above your head and at above your health bar, even more underneath you r health par is the amount of cooldown left for your special powers you can also get different types of sushi to give your self temporary power ups and heal your health. a ramen fully heals you, using a smoke bomb lets you bail out of a level and keep the stuff you found, like katana parts, gold(the currency), food... you can also buy most things including katana parts in a shop (that you have to find first before you can use) it with gold. add anything else you think would make the game better belllow (tell me what they are and ill aprove them):



# General

- Loading page and pause screen should have 
    - a "fork me on github" link to encourage adaptation
    - a link to "more games on [Maize.Live](https://maize.live)"
- For now, the project should be deployed as a static website
- Prepare the project to deploy on cloudflare using wrangler with preview url = false
- Show the game's version in an unused corner of the game. 
    - template: "v.<first 4 letters of the deployed git commit>"
- If the project allows, use responsive design and make sure to use the full screen on both PC and mobile with different screen sizes and aspect ratio 
    - mobile: mid-game, transition between horizontal and vertical screen should work without incorrect scaling
    - mobile: if possible, should prevent touch-based zooms that the user can't zoom back out
- Should write scripts to play the game as a human player
    - make sure the game is balanced and fun for a human player
    - record the gameplay for reference but don't commit the recordings
    - use this to improve the gameplay and reduce bugs
- Add a link to download the entire game as a single html file to play offline



# Choice of technology

- If 3D rendering is needed, use [three.js](https://threejs.org/), unless stated otherwise
- If multiplayer is needed, use [p3p2](https://p3p2.me), unless stated otherwise
- If a Physics engine is needed, decide on what's best



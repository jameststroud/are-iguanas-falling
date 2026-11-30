# Iguana photos for the home page slideshow

The slideshow sits beside "Why do iguanas fall out of trees?" on the home page.

## Edit captions, order, or credits

Open **`slides.js`** in this folder (on GitHub: click it, then the pencil icon).
Each photo has a block with its file name, an English caption (`en`), a Spanish
caption (`es`) and a short description for screen readers (`alt_en`, `alt_es`).
Every photo shows "Photo: James Stroud" automatically; add `credit: "Name",` to a
block to credit someone else.

## Add a photo

1. Upload the photo here: **Add file → Upload files**, then **Commit changes**.
   Use a `.jpg` with no spaces in the name (for example `warm-1.jpg`).
2. Open `slides.js`, copy one block, and change `file` to the new name and the captions.

A robot (the "Resize photos" GitHub Action) makes small web copies in `web/` and
`thumbs/` about a minute after you upload. Until then the page uses the original.
Don't edit those two folders by hand.

Only upload photos the lab has the right to use.

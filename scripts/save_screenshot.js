/*********************************************************************
Script for saving the samples panes as a PNG screenshot.
Copyright (C) 2026  Max Gashutin <maximilionuss@gmail.com>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*********************************************************************/

'use strict';

/* Fixed layout of the exported screenshot, in pixels, so that the
   result never depends on the current window size. */
const shotLayout = {
    outer: 24,          /* padding around the whole canvas       */
    panePad: 24,        /* padding inside each pane               */
    paneGap: 24,        /* gap between panes                      */
    paneRadius: 12,      /* corner radius of a pane                */
    sizeColumn: 56,      /* width of the "12 px" column            */
    tagColumn: 96,       /* width of the language name column      */
    textColumn: 620,     /* width of the sample text column        */
    columnGap: 12,       /* gap between columns                    */
    labelRow: 30,        /* height of the theme label row           */
    headingRow: 34,       /* height of a family heading row          */
    familyGap: 16,       /* gap between family blocks               */
    minimumRow: 14,       /* minimum height of a tiny sample row     */
};

/* Splits a sample into styled runs, mirroring its markup. */
function extractRuns(element) {
    const runs = [];

    element.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            if (node.textContent) {
                runs.push({
                    text: node.textContent,
                    bold: false,
                    italic: false,
                });
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            runs.push({
                text: node.textContent,
                bold: node.tagName === 'B',
                italic: node.tagName === 'I',
            });
        }
    });

    return runs;
}

const shotSamples = Array.from(
    document.querySelectorAll('#text-source [data-lang]'),
    (element) => ({
        label: element.dataset.label,
        runs: extractRuns(element),
    })
);

function shotPaneWidth() {
    return shotLayout.panePad * 2
        + shotLayout.sizeColumn
        + shotLayout.tagColumn
        + shotLayout.textColumn
        + 2 * shotLayout.columnGap;
}

/* Turns "rgb(r, g, b)" into "rgba(r, g, b, alpha)". */
function shotAlpha(color, alpha) {
    const channels = color.match(/\d+/g) || ['0', '0', '0'];
    return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`;
}

function shotFontSpec(run, size, family) {
    return `${run.italic ? 'italic ' : ''}${run.bold ? 'bold ' : ''}`
        + `${size}px ${family}`;
}

/* Baseline of text of size `size` centered in a row of `height`. */
function shotBaseline(rowTop, height, size) {
    return rowTop + height / 2 + size * 0.35;
}

/* Draws one theme pane: label, then one block per font family. */
function drawPane(context, originX, originY, theme, uiFont) {
    const layout = shotLayout;
    const width = shotPaneWidth();

    context.fillStyle = theme.background;
    context.beginPath();
    if (context.roundRect) {
        context.roundRect(
            originX, originY, width, shotPaneHeight(), layout.paneRadius
        );
    } else {
        context.rect(originX, originY, width, shotPaneHeight());
    }
    context.fill();

    /* Theme label. */
    context.fillStyle = theme.color;
    context.globalAlpha = 0.55;
    context.font = `600 12px ${uiFont}`;
    context.fillText(
        theme.label,
        originX + layout.panePad,
        shotBaseline(originY + layout.panePad, layout.labelRow, 12)
    );
    context.globalAlpha = 1;

    const rowHeights = fontSizes.map(
        (size) => Math.max(size * 1.6, layout.minimumRow)
    );
    let cursor = originY + layout.panePad + layout.labelRow;

    fontFamilies.forEach((family, familyIndex) => {
        if (familyIndex > 0) {
            const separator = Math.round(cursor + layout.familyGap / 2) + 0.5;
            context.strokeStyle = shotAlpha(theme.color, 0.12);
            context.beginPath();
            context.moveTo(originX + layout.panePad, separator);
            context.lineTo(originX + width - layout.panePad, separator);
            context.stroke();
            cursor += layout.familyGap;
        }

        /* Family heading, rendered in the family under test. */
        context.font = `600 19px ${family.name}`;
        context.fillText(
            family.name,
            originX + layout.panePad,
            shotBaseline(cursor, layout.headingRow, 19)
        );
        cursor += layout.headingRow;

        fontSizes.forEach((size, rowIndex) => {
            const height = rowHeights[rowIndex];
            const groupTop = cursor;

            if (rowIndex > 0) {
                context.strokeStyle = shotAlpha(theme.color, 0.08);
                context.beginPath();
                context.moveTo(
                    originX + layout.panePad,
                    Math.round(groupTop) + 0.5
                );
                context.lineTo(
                    originX + width - layout.panePad,
                    Math.round(groupTop) + 0.5
                );
                context.stroke();
            }

            /* Pixel size label, centered over the language rows. */
            context.globalAlpha = 0.55;
            context.font = `12px ${uiFont}`;
            context.fillText(
                `${size} px`,
                originX + layout.panePad,
                shotBaseline(groupTop, height * shotSamples.length, 12)
            );
            context.globalAlpha = 1;

            shotSamples.forEach((sample) => {
                const rowTop = cursor;

                /* Language tag. */
                context.globalAlpha = 0.6;
                context.font = `600 11px ${uiFont}`;
                context.fillText(
                    sample.label,
                    originX + layout.panePad + layout.sizeColumn
                        + layout.columnGap,
                    shotBaseline(rowTop, height, 11)
                );
                context.globalAlpha = 1;

                /* Styled runs of the sample text. */
                let x = originX + layout.panePad + layout.sizeColumn
                    + layout.columnGap + layout.tagColumn + layout.columnGap;
                sample.runs.forEach((run) => {
                    context.font = shotFontSpec(run, size, family.name);
                    context.fillText(
                        run.text,
                        x,
                        shotBaseline(rowTop, height, size)
                    );
                    x += context.measureText(run.text).width;
                });

                cursor += height;
            });
        });
    });
}

/* Height of a pane: label row plus one block per font family. */
function shotPaneHeight() {
    const layout = shotLayout;
    const rowsHeight = fontSizes.reduce(
        (sum, size) => sum + Math.max(size * 1.6, layout.minimumRow), 0
    );
    return layout.labelRow + layout.panePad * 2
        + fontFamilies.length
            * (layout.headingRow + rowsHeight * shotSamples.length)
        + (fontFamilies.length - 1) * layout.familyGap;
}

/* Widest sample line of the largest size, so that the text column of
   the canvas always fits without depending on the window size. */
function measureMaxTextWidth() {
    const context = document.createElement('canvas').getContext('2d');
    const maxSize = Math.max(...fontSizes);
    let max = 0;

    fontFamilies.forEach((family) => {
        shotSamples.forEach((sample) => {
            let width = 0;
            sample.runs.forEach((run) => {
                context.font = shotFontSpec(run, maxSize, family.name);
                width += context.measureText(run.text).width;
            });
            max = Math.max(max, width);
        });
    });

    return Math.ceil(max) + 8;
}

/* Name of the saved capture: "yaft-capture-yyyy_mm_dd-hh_mm_ss-N...",
   where the additional blocks N... come from the user agent string. */
function captureFileName() {
    const now = new Date();
    const pad = (value) => String(value).padStart(2, '0');

    const stamp = [
        now.getFullYear(),
        pad(now.getMonth() + 1),
        pad(now.getDate()),
    ].join('_')
        + '-'
        + [
            pad(now.getHours()),
            pad(now.getMinutes()),
            pad(now.getSeconds()),
        ].join('_');

    /* The user agent is split into filename-safe blocks, so that no
       character needing escaping ever reaches the file system. */
    const blocks = navigator.userAgent
        .split(/[^A-Za-z0-9]+/)
        .filter((block) => block.length > 0)
        .join('-');

    return `yaft-capture-${stamp}-${blocks}.png`;
}

/* Draws all theme panes side by side and saves them as a PNG. */
function drawShot() {
    const layout = shotLayout;
    const uiFont = getComputedStyle(document.body).fontFamily;

    layout.textColumn = measureMaxTextWidth();

    const themes = Array.from(document.querySelectorAll('.content-base'))
        .map((section) => {
            const style = getComputedStyle(section);
            return {
                label: section.querySelector('.theme-label').textContent
                    .toUpperCase(),
                color: style.color,
                background: style.backgroundColor,
            };
        });

    const paneHeight = shotPaneHeight();
    const canvas = document.createElement('canvas');
    canvas.width = layout.outer * 2
        + shotPaneWidth() * themes.length
        + layout.paneGap * (themes.length - 1);
    canvas.height = layout.outer * 2 + paneHeight;

    const context = canvas.getContext('2d');
    context.fillStyle = getComputedStyle(document.documentElement)
        .getPropertyValue('--color-bg').trim() || '#f0f0f0';
    context.fillRect(0, 0, canvas.width, canvas.height);

    themes.forEach((theme, index) => {
        drawPane(
            context,
            layout.outer + index * (shotPaneWidth() + layout.paneGap),
            layout.outer,
            theme,
            uiFont
        );
    });

    canvas.toBlob((blob) => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = captureFileName();
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    });
}

document.querySelector('.island-shot').addEventListener('click', drawShot);
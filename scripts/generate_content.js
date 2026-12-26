/*********************************************************************
Script for filling the index page with content from sample.
Copyright (C) 2024-2025  Max Gashutin <maximilionuss@gmail.com>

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

/* Font families under test, in display order. */
const fontFamilies = [
    { name: 'sans-serif', className: 'font-sans-serif' },
    { name: 'serif', className: 'font-serif' },
    { name: 'monospace', className: 'font-monospace' },
];

/* Pixel sizes for the sample rows, in ascending order. */
const fontSizes = [6, 7, 8, 10, 12, 14, 18, 24];

/* Canonical language samples, read from the hidden source block. */
const languageSamples = Array.from(
    document.querySelectorAll('#text-source [data-lang]'),
    (element) => ({
        lang: element.dataset.lang,
        label: element.dataset.label,
        html: element.innerHTML,
    })
);

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
}

/* One row per pixel size: the size label, then one cell per language.
   The grid rows are set explicitly so the size label can span them. */
function buildSizeRow(family, size) {
    const row = createElement('div', 'size-row');
    row.style.gridTemplateRows = `repeat(${languageSamples.length}, auto)`;
    row.appendChild(createElement('div', 'size-label', `${size} px`));

    languageSamples.forEach((sample) => {
        const tag = createElement('span', 'lang-tag', sample.label);
        tag.lang = sample.lang;
        row.appendChild(tag);

        const text = createElement('div', `lang-text ${family.className}`);
        text.innerHTML = sample.html;
        text.lang = sample.lang;
        text.style.fontSize = `${size}px`;
        row.appendChild(text);
    });

    return row;
}

/* One block per font family: heading, then one row per pixel size. */
function buildFamilyBlock(family) {
    const block = createElement('section', 'family-block');
    block.appendChild(
        createElement('h3', `family-heading ${family.className}`, family.name)
    );

    fontSizes.forEach((size) => {
        block.appendChild(buildSizeRow(family, size));
    });

    return block;
}

/* Fill every contrast theme with all font families. */
document.querySelectorAll(
    '.content-light, .content-dark, .content-low-contrast'
).forEach((theme) => {
    fontFamilies.forEach((family) => {
        theme.appendChild(buildFamilyBlock(family));
    });
});

/* ------------------------------------------------------------------ */
/* Resolved font family names                                            */
/*                                                                      */
/* Browsers do not expose which font they resolve for a generic family, */
/* so the names are matched best-effort by comparing rendered text       */
/* metrics of every installed font against the generic family itself.    */
/* This requires the Local Font Access API (queryLocalFonts), which is  */
/* currently only available in Chromium-based browsers. Where it is      */
/* unavailable or denied, the chips fall back to "system default".       */
/* ------------------------------------------------------------------ */

/* Probe strings covering the scripts used by the samples, so that
   script-specific fallback fonts are taken into account as well. */
const fontResolutionProbes = [
    'aAàäÿÞæœ',
    'БбёЁГгж',
    'あ漢字ひらがな',
    '你好世界字体',
];

/* Returns a function measuring the probe widths for a font spec. */
function createWidthMeasurer() {
    const context = document.createElement('canvas').getContext('2d');
    return (fontSpec) => {
        context.font = fontSpec;
        return fontResolutionProbes.map(
            (probe) => context.measureText(probe).width
        );
    };
}

/* Shows the resolved family names inside an island chip. */
function setResolvedName(chip, names) {
    const target = chip.querySelector('.island-font-resolved');

    if (names.length === 0) {
        target.textContent = 'system default';
        chip.title = 'The resolved font family names are unavailable: '
            + 'the browser does not expose them, or permission was denied.';
        return;
    }

    const shown = names.slice(0, 3);
    const suffix = names.length > shown.length
        ? ` +${names.length - shown.length}`
        : '';
    target.textContent = shown.join(', ') + suffix;
    chip.title = names.slice(0, 8).join(', ')
        + (names.length > 8 ? ' …' : '');
}

async function resolveFontFamilies() {
    const localFonts = await window.queryLocalFonts();

    const installedFamilies = Array.from(
        new Set(localFonts.map((font) => font.family))
    );
    const measure = createWidthMeasurer();

    const resolved = new Map();
    fontFamilies.forEach(({ name }) => {
        const target = measure(`48px ${name}`);
        resolved.set(
            name,
            installedFamilies.filter((family) => {
                const widths = measure(`48px "${family}"`);
                return target.every(
                    (width, index) => Math.abs(width - widths[index]) < 0.01
                );
            })
        );
    });

    Array.from(document.querySelectorAll('.island-font')).forEach((chip) => {
        setResolvedName(chip, resolved.get(chip.dataset.fontFamily) || []);
    });
}

/* Browsers without the Local Font Access API can never resolve the
   names; elsewhere the first call may throw until the browser is
   willing to ask for permission, which requires a user interaction. */
function startFontResolution() {
    const chips = Array.from(document.querySelectorAll('.island-font'));

    if (typeof window.queryLocalFonts !== 'function') {
        chips.forEach((chip) => setResolvedName(chip, []));
        return;
    }

    const retryOnInteraction = () => {
        const handler = () => resolveFontFamilies().catch(() => {
            chips.forEach((chip) => setResolvedName(chip, []));
        });
        window.addEventListener('pointerdown', handler, { once: true });
        window.addEventListener('keydown', handler, { once: true });
    };

    resolveFontFamilies().catch(retryOnInteraction);
}

startFontResolution();

/* Show all samples when everything is ready */
document.querySelectorAll('.container-samples').forEach((element) => {
    element.style.opacity = 1;
});
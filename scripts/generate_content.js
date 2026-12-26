/*********************************************************************
Script for filling the index page with content from sample.
Copyright (C) 2024-2026  maximilionus <maximilionuss@gmail.com>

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

/* Show all samples when everything is ready */
document.querySelectorAll('.container-samples').forEach((element) => {
    element.style.opacity = 1;
});

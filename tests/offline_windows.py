"""Open actual file:// previews and check all UI themes. Optional previous release path."""
from pathlib import Path
import sys

from probe import Browser, W

# Use fixed sizes and computed CSS. Moving traffic and time make image hashes unreliable.
STYLE = """(() => {
  const selectors = ['body','header','#info','#tools','button.primary','#source','.mini','#settings'];
  const props = ['backgroundColor','color','borderColor','borderRadius','fontSize','fontFamily','boxShadow'];
  return selectors.map(s => {
    const css = getComputedStyle(document.querySelector(s));
    return props.map(p => css[p]);
  });
})()"""


def loadPreview(browser, app):
    browser.go((app / 'Preview Demo.html').as_uri())
    js = browser.js
    assert js('!!embedded && city.length===54 && !data.canCreate && !!world')
    appearances = {}
    for theme in js('choices.theme'):
        js(f'applyDisplay({{motion:false,theme:"{theme}"}})')
        browser.wait('!dirty')
        assert js('gl.getError()===0 && document.body.dataset.theme===display.theme')
        appearances[theme] = js(STYLE)
    assert len(set(map(str, appearances.values()))) == len(appearances)
    return appearances


if __name__ == '__main__':
    browser = Browser()
    try:
        browser.size(1380, 850)
        current = loadPreview(browser, W.parent)
        if len(sys.argv) > 1:
            previous = loadPreview(browser, Path(sys.argv[1]).resolve())
            for theme in current:
                assert current[theme] == previous[theme], theme
            print('Sampled UI styles match previous release')
        print('Offline preview and themes passed', list(current))
    finally:
        browser.close()

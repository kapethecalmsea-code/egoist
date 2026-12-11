# Adds the add-to-bag "feel" (buzz + paper-bag sounds) to the store script. Used by split-live.py and the demo build.
import pathlib
FEEL = (pathlib.Path(__file__).parent / 'feel.js').read_text()

def apply(s, one):
    s = one("  const bagFx = (() => {", FEEL + "  const bagFx = (() => {", s)
    s = one("    return (card, it) => {\n      if (reduce) { setCount(items.length); return; }",
            "    return (card, it) => {\n      feel.wake();\n      if (reduce) { setCount(items.length); feel.land(); return; }", s)
    s = one("    function land() {\n      setCount(", "    function land() {\n      feel.land();\n      setCount(", s)
    s = one("      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.93)', offset: .3 }",
            "      feel.drop();\n      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.93)', offset: .3 }", s)
    s = one("      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(.96,1.015)', offset: .6 }, { transform: 'scale(1,1)' }], 320, { easing: 'ease-in-out' });",
            "      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(.96,1.015)', offset: .6 }, { transform: 'scale(1,1)' }], 320, { easing: 'ease-in-out' });\n      setTimeout(feel.shut, 220);", s)
    s = one("      await wait(180);\n      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.02,.97)', offset: .4 }",
            "      await wait(180);\n      feel.seal();\n      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.02,.97)', offset: .4 }", s)
    return s

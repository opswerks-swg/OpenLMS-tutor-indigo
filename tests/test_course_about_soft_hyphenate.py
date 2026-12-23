"""
Tests for soft_hyphenate() in the course about page template (course_about.html).

Run from the theme repo root, no dependencies:
    python3 tests/test_course_about_soft_hyphenate.py

The helper lives in the template's <%! %> module block, which also imports Django, so only
the helper's own lines (from `_SOFT_HYPHEN =` to the line before `AssignmentStatus =`) are
executed here. The cases mirror the card helper tests (tests/js/lw-courses-tabs.test.js and
the MFEs' softHyphenate tests) so the about page and the cards split titles the same way.
"""

import re
import sys
import unicodedata
from pathlib import Path

TEMPLATE = (
    Path(__file__).resolve().parent.parent
    / "tutorindigo/templates/indigo/lms/templates/courseware/course_about.html"
)
def load_helper():
    source = TEMPLATE.read_text(encoding="utf-8")
    start = source.index("_SOFT_HYPHEN =")
    end = source.index("AssignmentStatus =", start)
    namespace = {"re": re, "unicodedata": unicodedata}
    exec(source[start:end], namespace)  # noqa: S102 - trusted repo file, helper lines only
    return namespace


_HELPER = load_helper()
soft_hyphenate = _HELPER["soft_hyphenate"]
SHY = _HELPER["_SOFT_HYPHEN"]
MIN_WORD = _HELPER["_SOFT_HYPHEN_MIN_WORD"]
ZWJ = _HELPER["_ZERO_WIDTH_JOINER"]
CASES = []


def case(fn):
    CASES.append(fn)
    return fn


@case
def short_words_spaces_and_empty_values_are_left_alone():
    assert soft_hyphenate("Assigned Courses") == "Assigned Courses"
    assert soft_hyphenate("") == ""
    assert soft_hyphenate(None) == ""


@case
def a_long_word_gets_a_soft_hyphen_between_every_character():
    long = "CoursesCourses12"
    assert soft_hyphenate(f"Assigned {long}") == f"Assigned {SHY.join(long)}"
    # One character under the threshold is left alone; the threshold length is split.
    assert soft_hyphenate("A" * (MIN_WORD - 1)) == "A" * (MIN_WORD - 1)
    assert SHY in soft_hyphenate("A" * MIN_WORD)


@case
def stripping_soft_hyphens_gives_back_the_title():
    title = "Intro to Internationalization and AssignedAssignedAssigned"
    assert soft_hyphenate(title).replace(SHY, "") == title


@case
def emoji_and_combining_accents_are_never_split():
    tricky = "Cafe\u0301Cafe\u0301\U0001F600Cafe\u0301Cafe\u0301"
    out = soft_hyphenate(tricky)
    assert f"{SHY}\u0301" not in out, "no break before a combining mark"
    assert out.replace(SHY, "") == tricky


@case
def thai_vowel_and_tone_marks_stay_on_their_letter():
    thai = "การเรียนรู้ภาษาไทยเบื้องต้น"
    out = soft_hyphenate(thai)
    for i, ch in enumerate(out):
        if ch == SHY:
            assert not unicodedata.category(out[i + 1]).startswith("M"), "no break before a mark"
    assert SHY in out
    assert out.replace(SHY, "") == thai


@case
def zero_width_joiner_sequences_are_never_split():
    family = f"\U0001F468{ZWJ}\U0001F469{ZWJ}\U0001F467" * 5
    out = soft_hyphenate(family)
    assert f"{SHY}{ZWJ}" not in out and f"{ZWJ}{SHY}" not in out
    assert out.replace(SHY, "") == family


def main():
    failed = 0
    for fn in CASES:
        name = fn.__name__.replace("_", " ")
        try:
            fn()
            print(f"  ok   {name}")
        except AssertionError as error:
            failed += 1
            print(f"  FAIL {name}\n       {error}")
    print(f"\n{len(CASES) - failed} passed, {failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

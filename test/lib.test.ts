import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText, parsePastedTranscript } from "../lib/captions.ts";
import { locate } from "../lib/grounding.ts";
import { makeQuiz } from "../lib/quiz.ts";
import type { Word } from "../lib/types.ts";
import { formatTime, parseVideoId } from "../lib/youtube.ts";

test("parseVideoId accepts the common URL shapes", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [
    id,
    `https://www.youtube.com/watch?v=${id}&t=30s`,
    `https://www.youtube.com/watch?list=PL1&v=${id}`,
    `youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://m.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}?feature=share`,
    ` https://www.youtube.com/embed/${id} `,
  ]) assert.equal(parseVideoId(url), id, url);
});

test("parseVideoId rejects everything else", () => {
  for (const url of ["", "hello", "https://example.com/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/@channel"])
    assert.equal(parseVideoId(url), null, url);
});

test("formatTime", () => {
  assert.equal(formatTime(65.9), "1:05");
  assert.equal(formatTime(3661), "1:01:01");
});

test("cleanText decodes entities and strips tags", () => {
  assert.equal(cleanText("it&#39;s <c>fine</c> &amp;\n good"), "it's fine & good");
});

test("pasted SRT, VTT with repeated lines, panel text and plain text", () => {
  assert.deepEqual(parsePastedTranscript("1\r\n00:00:01,500 --> 00:00:03,000\r\nHello\r\nthere\r\n\r\n2\r\n00:01:02,000 --> 00:01:04,000\r\nBye"), [
    { start: 1.5, text: "Hello" }, { start: 1.5, text: "there" }, { start: 62, text: "Bye" },
  ]);
  assert.deepEqual(parsePastedTranscript("WEBVTT\n\n00:01.000 --> 00:02.000\nfirst line\n\n00:02.000 --> 00:03.000\nfirst line\nsecond<00:02.500><c> line</c>"), [
    { start: 1, text: "first line" }, { start: 2, text: "second line" },
  ]);
  assert.deepEqual(parsePastedTranscript("Intro\n0:00\nso today\n1:05\n1 minute, 5 seconds\nwe're going\nto talk\n1:02:03 about it"), [
    { start: 0, text: "so today" }, { start: 65, text: "we're going to talk" }, { start: 3723, text: "about it" },
  ]);
  assert.deepEqual(parsePastedTranscript("One thing. Is it?\nYes."), [
    { start: null, text: "One thing." }, { start: null, text: "Is it?" }, { start: null, text: "Yes." },
  ]);
  assert.deepEqual(parsePastedTranscript("  "), []);
});

const segments = ["so I was thinking about", "how it turns out that", "we don't really need", "all of this stuff"].map((text, i) => ({ start: i * 3, text }));

test("locate keeps real sentences, repairs wrong line numbers, drops invented ones", () => {
  assert.equal(locate("It turns out that we don’t really need all of this stuff.", 1, segments), 1);
  assert.equal(locate("We don't really need all of this stuff.", 99, segments), 2);
  assert.equal(locate("Practice makes perfect, my friend.", 0, segments), null);
  assert.equal(locate("", 0, segments), null);
});

test("makeQuiz blanks the expression and offers the answer once", () => {
  const word = (surface: string): Word => ({ term: surface, surface, pronunciation: "", partOfSpeech: "", meaning: "", note: "", example: `They ${surface} it.`, exampleTranslation: "", start: null });
  const quiz = makeQuiz(["took", "made", "left", "Found"].map(word));
  assert.equal(quiz.length, 4);
  for (const question of quiz) {
    assert.equal(question.before, "They ");
    assert.equal(question.after, " it.");
    assert.equal(question.options.length, 4);
    assert.equal(question.options.filter((option) => option === question.word.surface.toLowerCase()).length, 1);
  }
  assert.deepEqual(makeQuiz(["took", "made"].map(word)), []);
});

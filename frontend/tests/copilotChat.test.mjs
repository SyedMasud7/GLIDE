import assert from "node:assert/strict";
import test from "node:test";

import { chatReply } from "../src/lib/data/copilotChat.ts";

const context = {
  firstName: "Asha",
  targetCareer: "Civil Engineer",
  careerDomain: "Engineering",
  skills: ["AutoCAD"],
  unsetLevels: 1,
  skillGaps: [{ skill: "Structural Analysis", importance: "high" }],
  readiness: {
    score: 46,
    parts: [
      { label: "Proficiency", score: 25 },
      { label: "Education", score: 100 },
    ],
  },
  hiring: {
    city: { name: "Bengaluru", changePercent: 2 },
    career: { career: "Civil Engineer", category: "Construction and engineering", changePercent: 2 },
    skills: [{ skill: "Structural Analysis", changePercent: 2, careerCount: 3 }],
    sourceName: "Test source",
  },
  courses: { "Structural Analysis": [{ title: "Solid Mechanics", provider: "MIT" }] },
};

/** Plays a conversation and returns the assistant's messages. */
function talk(...prompts) {
  const history = [];
  for (const prompt of prompts) {
    const reply = chatReply(prompt, context, history);
    history.push({ id: "u", role: "user", content: prompt, timestamp: 0 });
    history.push({ id: "a", role: "assistant", content: reply.text, timestamp: 0, ...reply });
  }
  return history.filter((message) => message.role === "assistant").map((message) => message.content);
}

test("chats naturally and varies its greetings", () => {
  const [first, second] = talk("hi", "hello");
  assert.match(first, /Asha/);
  assert.notEqual(first, second);
  assert.match(talk("how are you?")[0], /how/i);
  assert.match(talk("tell me a joke")[0], /😄/);
  assert.match(talk("thanks!")[0], /welcome|help/i);
  assert.match(talk("I'm so stressed about placements")[0], /counsellor|heavy/);
});

test("understands yes, no and tell me more from the last answer", () => {
  const replies = talk("how ready am I?", "yes", "sure");
  assert.match(replies[0], /46%/);
  assert.match(replies[1], /Structural Analysis/);
  assert.match(replies[2], /Solid Mechanics/);
  assert.match(talk("how ready am I?", "no thanks")[1], /instead|mind/);
  assert.match(talk("how is hiring in my city", "tell me more")[0], /Bengaluru.*\+2%/s);
});

test("runs a mock interview until it is stopped", () => {
  const replies = talk(
    "practise an interview",
    "I am a final year student and I like designing safe buildings for my city",
    "stop",
  );
  assert.match(replies[0], /interviewer/);
  assert.match(replies[1], /Next one/);
  assert.match(replies[2], /Good session/);
});

test("does not invent facts", () => {
  assert.match(talk("what salary will I get?")[0], /won't guess/);
  assert.match(talk("who won the world cup in 1998 my friend")[0], /not sure|outside/);
  assert.match(talk("are you a real person?")[0], /not a person/);
});

test("puts safety first, even during an interview", () => {
  assert.match(talk("practise an interview", "honestly I feel like I want to die these days")[1], /14416/);
});

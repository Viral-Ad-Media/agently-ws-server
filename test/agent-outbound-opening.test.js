"use strict";

const assert = require("assert");
const test = require("node:test");
const voiceBehavior = require("../lib/voice-behavior");

const RULES = {
  outboundGreeting:
    "Hi, this is Mabel, an AI assistant with Luqman Branding. May I speak with {first_name}?",
  outboundGreetingNoName:
    "Hi, this is Mabel, an AI assistant with Luqman Branding. Do you have a quick moment?",
};

function opener({ rules = RULES, recipientName = "Jordan Smith", precomputed = "" } = {}) {
  return voiceBehavior.resolveOpeningGreeting({
    agent: { name: "Mabel", rules },
    direction: "outbound",
    recipientName,
    callPurpose: "help you get ready for your free trading Discovery Session",
    precomputed,
    agentName: "Mabel",
    organizationName: "Luqman Branding",
  });
}

test("agent's own outbound opener is spoken with the first name filled in", () => {
  assert.strictEqual(
    opener(),
    "Hi, this is Mabel, an AI assistant with Luqman Branding. May I speak with Jordan?",
  );
});

test("the agent's opener outranks the pre-call generated line", () => {
  assert.match(opener({ precomputed: "Hello Jordan, I'm calling about money." }), /May I speak with Jordan\?$/);
});

test("unknown name uses the no-name variant, never an empty placeholder", () => {
  const line = opener({ recipientName: "" });
  assert.strictEqual(line, RULES.outboundGreetingNoName);
  assert.ok(!line.includes("{"));
});

test("unknown name and no variant falls back to the normal opener", () => {
  const line = opener({ recipientName: "", rules: { outboundGreeting: RULES.outboundGreeting } });
  assert.ok(!line.includes("{"), line);
  assert.match(line, /Mabel/);
});

test("rules saved as a JSON string are read too", () => {
  assert.match(opener({ rules: JSON.stringify(RULES) }), /May I speak with Jordan\?$/);
});

test("agents without an opener keep the generated greeting", () => {
  assert.match(opener({ rules: {} }), /^Hello Jordan Smith, this is Mabel from Luqman Branding\./);
});

test("an outbound-style dashboard greeting is used as the opener", () => {
  const line = voiceBehavior.resolveOpeningGreeting({
    agent: { name: "Mabel", greeting: "Hey {first_name}, it's Mabel with Luqman Branding. Got a minute?" },
    direction: "outbound",
    recipientName: "Jordan Smith",
    agentName: "Mabel",
    organizationName: "Luqman Branding",
  });
  assert.strictEqual(line, "Hey Jordan, it's Mabel with Luqman Branding. Got a minute?");
});

test("an inbound dashboard greeting is never spoken on an outbound call", () => {
  const line = voiceBehavior.resolveOpeningGreeting({
    agent: { name: "Mabel", greeting: "Thanks for calling Luqman Branding, how can I help?" },
    direction: "outbound",
    recipientName: "Jordan",
    agentName: "Mabel",
    organizationName: "Luqman Branding",
  });
  assert.ok(!/thanks for calling|how can i help/i.test(line), line);
});

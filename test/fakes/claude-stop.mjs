#!/usr/bin/env node
// A stand-in for `claude` for the stop's test (test/code-stop.test.mjs): it acts as Claude Code 2.1.332 did when probed
// (.scratch/one-orion/stop-probe/FINDINGS.md). It logs the hooks `initialize` registered; on the first user message it
// calls the host's hook back for one tool call (STOP_FAKE_TOOL: { tool_name, tool_input }); an `ask` answer becomes a
// can_use_tool request (with one "always" suggestion, as Claude offers), anything else lets the tool "run"; then it
// ends the turn. Every line it is sent, and what it decided, goes to STOP_FAKE_LOG.
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (args[0] === '--version') { process.stdout.write(`${process.env.STOP_FAKE_VERSION || '2.1.332'} (Claude Code)\n`); process.exit(0); }
if (args[0] === 'auth') { process.stdout.write(JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', subscriptionType: 'max' }) + '\n'); process.exit(0); }
const LOG = process.env.STOP_FAKE_LOG;
const log = (o) => LOG && appendFileSync(LOG, JSON.stringify(o) + '\n');
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const tool = JSON.parse(process.env.STOP_FAKE_TOOL || '{"tool_name":"Bash","tool_input":{"command":"ls"}}');
let hookId = null, n = 0;
const result = () => { out({ type: 'result', subtype: 'success', is_error: false, session_id: 's', total_cost_usd: 0, usage: {} }); };
out({ type: 'system', subtype: 'init', session_id: 's', model: 'fake', tools: [], permissionMode: 'auto' });
let buf = '';
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    let m; try { m = JSON.parse(line); } catch { continue; }
    log({ in: m });
    if (m.type === 'control_request' && m.request?.subtype === 'initialize') {
      hookId = m.request.hooks?.PreToolUse?.[0]?.hookCallbackIds?.[0] || null;
      out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: { commands: [], models: [] } } });
    } else if (m.type === 'control_request') {
      out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: {} } });
    } else if (m.type === 'user') {
      out({ type: 'assistant', message: { id: 'm1', role: 'assistant', content: [{ type: 'tool_use', id: 'tu1', name: tool.tool_name, input: tool.tool_input }] }, session_id: 's' });
      if (!hookId) { log({ ran: true, why: 'no hook' }); result(); continue; }
      out({ type: 'control_request', request_id: 'h' + (++n), request: { subtype: 'hook_callback', callback_id: hookId, tool_use_id: 'tu1', input: { hook_event_name: 'PreToolUse', tool_name: tool.tool_name, tool_input: tool.tool_input, tool_use_id: 'tu1', cwd: process.cwd() } } });
    } else if (m.type === 'control_response' && /^h/.test(m.response?.request_id || '')) {
      const d = m.response.response?.hookSpecificOutput?.permissionDecision || null;
      log({ hook: d, reason: m.response.response?.hookSpecificOutput?.permissionDecisionReason || null });
      if (m.response.subtype !== 'success') { log({ ran: false, why: 'hook failed: onFailure block' }); result(); continue; }
      if (d === 'ask') out({ type: 'control_request', request_id: 'c' + n, request: { subtype: 'can_use_tool', tool_name: tool.tool_name, input: tool.tool_input, tool_use_id: 'tu1', decision_reason: m.response.response.hookSpecificOutput.permissionDecisionReason,
        permission_suggestions: [{ type: 'addRules', rules: [{ toolName: tool.tool_name }], behavior: 'allow', destination: 'localSettings' }] } });
      else if (d === 'deny') { log({ ran: false, why: 'deny' }); result(); }
      else { log({ ran: true }); result(); }
    } else if (m.type === 'control_response' && /^c/.test(m.response?.request_id || '')) {
      log({ answer: m.response.response, ran: m.response.response?.behavior === 'allow' });
      result();
    }
  }
});

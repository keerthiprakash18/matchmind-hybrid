import test from 'node:test';
import assert from 'node:assert/strict';
import * as commonmark from 'commonmark';
import {exportBrief} from '../src/session.mjs';
const event={id:'a',minute:21,team:'Us',type:'Shot',note:'Recorded a shot.'};
const session={home:'Our team',away:'Opponent',events:[event],goal:'Halftime briefing'};
const parser=new commonmark.Parser();

test('untrusted notes and model text stay inert in a CommonMark viewer with raw HTML enabled',()=>{
  const attacks=[
    '<img src="https://invalid.example/pixel" onerror="alert(1)">',
    '![Tracker](https://invalid.example/pixel)',
    '[Open](javascript:alert(1))',
    '<https://invalid.example/private-note>',
    '&#x3c;img src="https://invalid.example/pixel"&#x3e;',
    '\\![Tracker](https://invalid.example/pixel)',
    '[Reference][track]\n\n[track]: https://invalid.example/pixel',
    '```html\n<script>alert(1)</script>\n```'
  ];
  for(const attack of attacks){
    const brief=exportBrief({...session,home:'<img src=x>',events:[{...event,note:attack}],output:'Overview: **Synthetic QA only.**\nInsights:\n'+attack,source:'in_cloud'});
    const ast=parser.parse(brief);
    const walker=ast.walker();
    const unsafe=[];
    let node;
    while((node=walker.next())) if(node.entering&&['html_inline','html_block','link','image'].includes(node.node.type))unsafe.push(node.node.type);
    assert.deepEqual(unsafe,[],attack);
    const html=new commonmark.HtmlRenderer().render(ast);
    assert.doesNotMatch(html,/<(?:img|script|iframe|a)\b/i);
    assert.match(html,/<strong>Synthetic QA only\.<\/strong>/);
    assert.match(html,/&lt;img src=x&gt;/);
  }
});

test('downloaded brief preserves honest route, measured duration and unlogged-minute warnings',()=>{
  const brief=exportBrief({...session,events:[event,{...event,id:'b',note:'Another event at the same minute.'},{...event,id:'c',minute:35}],
    output:'Overview: Synthetic QA only.\nInsights:\n- A shot at minute 21.\n- An unlogged reference at minute 99.',
    source:'in_cloud',requestedMode:'hybrid',durationMs:1488});
  assert.match(brief,/Requested mode: Hybrid/);
  assert.match(brief,/Inference source: in_cloud/);
  assert.match(brief,/Observed response time: 1\.5s \(one request; not a benchmark\)/);
  assert.match(brief,/Logged notes: 3/);
  assert.match(brief,/Distinct logged minutes: 2/);
  assert.match(brief,/Matched logged minutes: 1\/2/);
  assert.match(brief,/Warning: Unlogged time references: 99′/);
  assert.match(brief,/does not identify which note supports a claim or prove tactical accuracy/);
});

test('exports never manufacture a run receipt or timing before generation',()=>{
  const brief=exportBrief({...session,output:'',source:'',requestedMode:'local',durationMs:123});
  assert.match(brief,/Not generated/);
  assert.doesNotMatch(brief,/Observed response time|Requested mode|Matched logged minutes/);
  for(const durationMs of [undefined,NaN,Infinity,-1]){
    const generated=exportBrief({...session,output:'Overview: Synthetic QA only.',source:'UNREPORTED',durationMs});
    assert.doesNotMatch(generated,/Observed response time/);
    assert.match(generated,/Warning: No recognized logged timestamps/);
  }
});

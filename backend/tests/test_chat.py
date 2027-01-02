"""Local contract tests. No external AI requests."""
import asyncio
import json
import httpx
from app.main import app
from app.dependencies.ai import get_ai_service

class Stub:
    async def stream_chat(self, messages, **kwargs):
        assert 'TraceDesk' in messages[0]['content']
        assert 'Permission-Aware RAG' in messages[0]['content']
        if messages[-1]['content'] == 'More?':
            assert messages[-2]['content'] == 'Hello Nishant'
        for chunk in ('Hello ', 'Nishant'):
            yield chunk

async def scenario():
    app.dependency_overrides[get_ai_service] = Stub
    try:
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as c:
            assert (await c.get('/health')).json()['status'] == 'healthy'
            assert (await c.head('/health')).status_code == 200
            url = '/api/chat/stream'
            assert (await c.post(url, json={'message':'  '})).status_code == 422
            req = {'message': 'Who is Nishant?'}
            for _ in range(2):
                response = await c.post(url, json=req)
                assert response.headers['content-type'].startswith('text/event-stream')
                events = [json.loads(s[6:]) for s in response.text.splitlines() if s.startswith('data: ')]
                assert [e['type'] for e in events] == ['conversation','delta','delta','done']
                req = {'message':'More?', 'conversation_id':events[0]['conversation_id']}
            assert (await c.delete('/api/chat/' + req['conversation_id'])).status_code == 204
            assert (await c.post(url, json=req)).status_code == 404
    finally:
        app.dependency_overrides.clear()

def test_stream_and_reset():
    asyncio.run(scenario())


def test_public_knowledge():
    from app.services.candidate_loader import get_candidate_loader
    from app.services.prompt_builder import PromptBuilder

    candidate = get_candidate_loader().get_candidate()
    context = PromptBuilder(candidate).build_system_prompt()
    assert all(term in context for term in ('VALOURS.in', 'Soundrift', 'Predicting Heart Disease'))
    assert '1,500+ teams' not in context
    for project in candidate.projects:
        assert f'https://www.nishantraj.me/projects/{project.id}/' in context


def test_portfolio_catalog():
    from app.services.candidate_loader import get_candidate_loader

    candidate = get_candidate_loader().get_candidate()
    major = ['Soundrift', 'TraceDesk', 'LLM Arena', 'Permission-Aware RAG']
    other = ['Smart Intruder', 'NSUT Genie', 'Muscle Torture Fitness']
    assert [p.name for p in candidate.projects if p.tier == 'major'] == major
    assert [p.name for p in candidate.projects if p.tier == 'additional'] == other
    assert [s.category for s in candidate.skills] == major + other
    assert [p.name for p in candidate.projects if 'RAG & document search' in p.topics] == [major[-1]]
    assert {a.id for a in candidate.achievements} == {
        'campus', 'hackathon', 'leetcode', 'titanic', *(f'kaggle-{i}' for i in range(1, 7))
    }

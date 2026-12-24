import { Logger } from '@nestjs/common';
import { GQLReqLoggingPlugin } from './gqlLogger';

describe('GQLReqLoggingPlugin', () => {
  const debug = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
  beforeEach(() => debug.mockClear());
  afterAll(() => debug.mockRestore());

  /** What is logged when the request comes in. */
  async function log(source: string, variables?: Record<string, unknown>) {
    const { didResolveSource } = await new GQLReqLoggingPlugin().requestDidStart();
    const context = { source, request: { operationName: 'Test', variables } };
    await didResolveSource(context as Parameters<typeof didResolveSource>[0]);

    return debug.mock.calls.map(([message]) => message).join('\n');
  }

  it('logs the query and its variables', async () => {
    const query = `query Test($where: CardWhereInput) {
  cards(where: $where, limit: 5) {
    total_rows
  }
}`;

    expect(await log(query, { where: { name: { eq: 'Shock' } } })).toBe(
      `GQL req received. OperationName: Test\n${query}\nGQL req variables: {"where":{"name":{"eq":"Shock"}}}`,
    );
  });

  it('hides only the password of a login', async () => {
    const variables = await log(
      'mutation ($username: String!, $password: String!) { login(username: $username, password: $password) }',
      { username: 'alice', password: 'hunter22' },
    );
    expect(variables).toContain('{"username":"alice","password":"[REDACTED]"}');

    const inline = await log('mutation { login(username: "alice", password: "hunter22") }');
    expect(inline).toContain('login(username: "alice", password: "[REDACTED]")');
  });

  it.each([
    [
      'a refresh token',
      'mutation ($refresh_token: String!) { logout(refresh_token: $refresh_token) }',
      { refresh_token: 'hunter22' },
    ],
    [
      'a variable of another name',
      'mutation ($p: String!) { login(password: $p) }',
      { p: 'hunter22' },
    ],
    ['a default value', 'mutation ($p: String = "hunter22") { login(password: $p) }', undefined],
    ['an input object', 'mutation { change(input: { new_password: "hunter22" }) }', undefined],
    [
      'a variable in an input object',
      'mutation ($p: String!) { change(input: { new_password: $p }) }',
      { p: 'hunter22' },
    ],
    [
      'a field of a variable',
      'mutation ($input: ChangeInput!) { change(input: $input) }',
      { input: { newPassword: 'hunter22' } },
    ],
    ['a list', 'mutation ($p: String!) { login(password: ["hunter22", $p]) }', { p: 'hunter22' }],
    ['a comment', '# hunter22\nmutation { logout(refresh_token: "a") }', undefined],
    ['a query with a syntax error', 'mutation { login(password: "hunter22" }', { p: 'hunter22' }],
  ])('hides the value in %s', async (_, query, variables) => {
    const logged = await log(query, variables);

    expect(logged).toContain('GQL req received');
    expect(logged).not.toContain('hunter22');
  });
});

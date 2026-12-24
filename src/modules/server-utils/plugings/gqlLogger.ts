import type {
  ApolloServerPlugin,
  BaseContext,
  GraphQLRequestContextDidResolveSource,
  GraphQLRequestContextWillSendResponse,
} from '@apollo/server';
import { Plugin } from '@nestjs/apollo';
import { Logger } from '@nestjs/common';
import {
  type ArgumentNode,
  Kind,
  type ObjectFieldNode,
  parse,
  print,
  type StringValueNode,
  visit,
} from 'graphql';

// The arguments and input fields whose values must not be logged, also e.g. new_password
const SENSITIVE_NAME = /password|token/i;
const REDACTED = '[REDACTED]';
const REDACTED_NODE: StringValueNode = { kind: Kind.STRING, value: REDACTED };

@Plugin()
export class GQLReqLoggingPlugin implements ApolloServerPlugin {
  private logger = new Logger('REQ');

  async requestDidStart() {
    const logger = this.logger;

    return {
      async didResolveSource({
        request,
        source,
      }: GraphQLRequestContextDidResolveSource<BaseContext>) {
        if (request.operationName !== 'IntrospectionQuery') {
          const { query, variables } = redactRequest(source, request.variables);
          logger.debug('GQL req received. OperationName: ' + request.operationName + '\n' + query);
          logger.debug('GQL req variables: ' + variables);
        }
      },
      async willSendResponse(requestContext: GraphQLRequestContextWillSendResponse<BaseContext>) {
        if (requestContext.request.operationName !== 'IntrospectionQuery') {
          if (!requestContext.errors) {
            logger.debug('GQL req finished successfully');
          } else {
            logger.debug('GQL req finished with errors');
          }
        }
      },
    };
  }
}

/**
 * The query and its variables as JSON, for logging, with the values of sensitive arguments and input
 * fields replaced. Hides them wherever they are: written in the query, or in a variable of any name.
 * The query is left out if it can't be parsed, as there's no telling what is sensitive in it.
 */
function redactRequest(query: string, variables: Record<string, unknown> | undefined) {
  const sensitiveVariables = new Set<string>();
  const isSensitiveVariable = (name: string) =>
    SENSITIVE_NAME.test(name) || sensitiveVariables.has(name);

  const findVariables = ({ name, value }: ArgumentNode | ObjectFieldNode) => {
    if (SENSITIVE_NAME.test(name.value)) {
      visit(value, { Variable: (variable) => void sensitiveVariables.add(variable.name.value) });
    }
  };
  const redact = <T extends ArgumentNode | ObjectFieldNode>(node: T): T | undefined =>
    SENSITIVE_NAME.test(node.name.value) && node.value.kind !== Kind.VARIABLE
      ? { ...node, value: REDACTED_NODE }
      : undefined;

  let redactedQuery: string;
  try {
    const document = parse(query);
    visit(document, { Argument: findVariables, ObjectField: findVariables });
    redactedQuery = print(
      visit(document, {
        Argument: redact,
        ObjectField: redact,
        VariableDefinition: (node) =>
          node.defaultValue && isSensitiveVariable(node.variable.name.value)
            ? { ...node, defaultValue: REDACTED_NODE }
            : undefined,
      }),
    );
  } catch {
    return { query: '(not logged, as it has a syntax error)', variables: '(not logged)' };
  }

  return {
    query: redactedQuery,
    variables: JSON.stringify(variables, (name, value) =>
      isSensitiveVariable(name) ? REDACTED : value,
    ),
  };
}

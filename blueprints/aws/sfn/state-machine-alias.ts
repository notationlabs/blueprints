// Generated from state-machine-alias.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {} as const;

/** The Step Functions state machine alias, with the fields of all of its calls. */
export type StateMachineAlias = {
  stateMachineAliasArn: string;
  description?: string;
  name?: string;
  routingConfiguration?: Array<{
    stateMachineVersionArn?: string;
    weight?: number;
  }>;
  creationDate?: Date;
  updateDate?: Date;
};

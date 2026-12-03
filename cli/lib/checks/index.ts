import { readBlueprints } from "../files/blueprints.ts";
import { clientNamesAreSound, clientTypesCanBeWritten } from "./client.ts";
import { uniqueErrors, uniqueNames, uniqueSteps } from "./duplicates.ts";
import {
  readCallsMap,
  requiredCallsSend,
  uniqueByFieldsExist,
} from "./fields.ts";
import { idIsUnique, idMatchesPath, versionIsBumped } from "./file.ts";
import { functionsAgree, pathParamsAreSent } from "./functions.ts";
import { afterNamesSteps, stepsAreOrdered } from "./operations.ts";
import { citationsExist, notePathsExist, testsAreCited } from "./proofs.ts";
import {
  callsAreUsed,
  referencedFieldsExist,
  referencesResolve,
  relatedResources,
} from "./references.ts";
import { type Check, toSubject } from "./subject.ts";

const CHECKS: Check[] = [
  versionIsBumped,
  idMatchesPath,
  uniqueNames,
  uniqueSteps,
  uniqueErrors,
  referencesResolve,
  callsAreUsed,
  relatedResources,
  requiredCallsSend,
  uniqueByFieldsExist,
  readCallsMap,
  afterNamesSteps,
  stepsAreOrdered,
  notePathsExist,
  citationsExist,
  testsAreCited,
  idIsUnique,
  referencedFieldsExist,
  functionsAgree,
  pathParamsAreSent,
  clientNamesAreSound,
  clientTypesCanBeWritten,
];

/** Each blueprint file with its errors. */
export function checkBlueprints() {
  const subjects = readBlueprints().map(toSubject);
  return subjects.map((subject) => ({
    filePath: subject.filePath,
    errors: CHECKS.flatMap((check) => check(subject, subjects)),
  }));
}

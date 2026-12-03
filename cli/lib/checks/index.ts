import { readBlueprints } from "../files/blueprints.ts";
import { uniqueErrors, uniqueNames, uniqueSteps } from "./duplicates.ts";
import {
  readCallsMap,
  requiredCallsSend,
  uniqueByFieldsExist,
} from "./fields.ts";
import { idIsUnique, idMatchesPath, versionIsBumped } from "./file.ts";
import {
  functionNamesAreFree,
  functionNamesAreUnique,
  functionsAreRest,
  sharedCallsAgree,
} from "./functions.ts";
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
  functionsAreRest,
  functionNamesAreFree,
  functionNamesAreUnique,
  sharedCallsAgree,
];

/** Each blueprint file with its errors. */
export function checkBlueprints() {
  const subjects = readBlueprints().map(toSubject);
  return subjects.map((subject) => ({
    filePath: subject.filePath,
    errors: CHECKS.flatMap((check) => check(subject, subjects)),
  }));
}

import {
  misplacedBlueprintFiles,
  readBlueprints,
} from "../files/blueprints.ts";
import {
  conditionValuesAreValues,
  discriminantsAreRequired,
  preservesVariantsOnReadHasVariants,
  requiredWhenIsAccepted,
} from "./conditions.ts";
import { uniqueErrors, uniqueNames, uniqueSteps } from "./duplicates.ts";
import { errorsAreMatchable } from "./errors.ts";
import {
  conditionalFieldsAreNotRequired,
  everySetterHasSetters,
  ignoredOnUpdateByFits,
  immutableIsNotReplaced,
  mappedFieldsAreReturned,
  neverReturnedIsNotMapped,
  returningCallsMap,
  readOnlyValuesAreValues,
  requiredCallsSend,
  rotationCallsReturn,
  uniqueByFieldsExist,
} from "./fields.ts";
import { idIsUnique, idMatchesPath, versionIsBumped } from "./file.ts";
import {
  callNamesFit,
  callsHaveOneBlueprint,
  containerAgreesWithMembers,
  listFieldsAreMappedWhole,
  omittedFromResponseWhenIsInReturns,
  pathParamsAreSent,
  requiredIsInSends,
  templatesFit,
  unmappedMembersFit,
} from "./functions.ts";
import {
  dependsOnNamesSteps,
  lookupsMatchOperations,
  stepsAreOrdered,
  pollCallsReturn,
} from "./operations.ts";
import { citationsExist, noteTargetsExist, testsAreCited } from "./proofs.ts";
import {
  callsAreUsed,
  crossCallsResolve,
  nonLifecycleCallsStandApart,
  referencedFieldsExist,
  referencesResolve,
  referencedResourcesAreUsed,
  sensitiveIsInNonLifecycleCalls,
} from "./references.ts";
import { type Check, toSubject } from "./subject.ts";

const CHECKS: Check[] = [
  versionIsBumped,
  idMatchesPath,
  uniqueNames,
  uniqueSteps,
  uniqueErrors,
  errorsAreMatchable,
  referencesResolve,
  crossCallsResolve,
  callsAreUsed,
  nonLifecycleCallsStandApart,
  sensitiveIsInNonLifecycleCalls,
  referencedResourcesAreUsed,
  requiredCallsSend,
  uniqueByFieldsExist,
  returningCallsMap,
  mappedFieldsAreReturned,
  neverReturnedIsNotMapped,
  everySetterHasSetters,
  ignoredOnUpdateByFits,
  rotationCallsReturn,
  conditionalFieldsAreNotRequired,
  readOnlyValuesAreValues,
  immutableIsNotReplaced,
  conditionValuesAreValues,
  requiredWhenIsAccepted,
  preservesVariantsOnReadHasVariants,
  dependsOnNamesSteps,
  lookupsMatchOperations,
  stepsAreOrdered,
  pollCallsReturn,
  noteTargetsExist,
  citationsExist,
  testsAreCited,
  idIsUnique,
  referencedFieldsExist,
  callNamesFit,
  callsHaveOneBlueprint,
  pathParamsAreSent,
  omittedFromResponseWhenIsInReturns,
  requiredIsInSends,
  unmappedMembersFit,
  containerAgreesWithMembers,
  listFieldsAreMappedWhole,
  templatesFit,
];

// Checks whose problems are warnings, which `pok check` reports and passes.
const WARNINGS: Check[] = [discriminantsAreRequired];

/**
 * Each blueprint file with its errors and warnings, and each JSON file in
 * `blueprints` that isn't at the path of a blueprint.
 */
export function checkBlueprints() {
  const subjects = readBlueprints().map(toSubject);
  const misplaced = misplacedBlueprintFiles().map((filePath) => ({
    filePath,
    errors: [
      "isn't at the path of a blueprint, blueprints/<provider>/<service>/<resource>.json, so no check or client reads it",
    ],
    warnings: [],
  }));
  return [
    ...subjects.map((subject) => ({
      filePath: subject.filePath,
      errors: CHECKS.flatMap((check) => check(subject, subjects)),
      warnings: WARNINGS.flatMap((check) => check(subject, subjects)),
    })),
    ...misplaced,
  ];
}

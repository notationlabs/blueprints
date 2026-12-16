import fs from "node:fs";
import type { Blueprint, Note } from "../../../schema/index.d.ts";
import { listTestFiles, testNames } from "../files/tests.ts";
import { isCalendarDate } from "../../utils/date.ts";
import { getPath, walkObjects } from "../../utils/json.ts";
import { listCitations } from "../queries/citations.ts";
import { idFromPath } from "../files/blueprints.ts";
import type { Check } from "./subject.ts";

// A note's `appliesTo` names a property of the object that holds the note.
export const noteTargetsExist: Check = ({ blueprint }) => {
  const errors: string[] = [];
  walkObjects(blueprint, (object, pointer) => {
    const notes: Note[] = Array.isArray(object.notes) ? object.notes : [];
    for (const note of notes) {
      if (note.appliesTo && getPath(object, note.appliesTo) === undefined) {
        errors.push(
          `${pointer}: note's appliesTo does not exist: ${note.appliesTo}`,
        );
      }
    }
  });
  return errors;
};

export const citationsExist: Check = ({ blueprint }) =>
  listCitations(blueprint).flatMap(({ pointer, index, test }) => {
    const at = `${pointer}.tests[${index}]`;
    const errors: string[] = [];
    if (!fs.existsSync(test.path)) {
      errors.push(`${at}.path does not exist: ${test.path}`);
    } else if (!testNames(test.path).has(test.name)) {
      errors.push(`${at}.name is not a test in ${test.path}: ${test.name}`);
    }
    if (!isCalendarDate(test.verifiedAt)) {
      errors.push(`${at}.verifiedAt is not a valid date: ${test.verifiedAt}`);
    }
    return errors;
  });

// Each test in the blueprint's test folder is cited by the blueprint.
export const testsAreCited: Check = ({ filePath, blueprint }) =>
  uncitedTests(blueprint, idFromPath(filePath));
export function uncitedTests(blueprint: Blueprint, id = blueprint.id) {
  const cited = new Set(
    listCitations(blueprint).map(({ test }) => `${test.path}::${test.name}`),
  );
  return listTestFiles(id).flatMap((testPath) =>
    [...testNames(testPath)]
      .filter((name) => !cited.has(`${testPath}::${name}`))
      .map((name) => `uncited test in ${testPath}: ${name}`),
  );
}

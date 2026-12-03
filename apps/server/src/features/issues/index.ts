export { issuesRoutes } from "./routes/issues.routes";
export { getIssueById } from "./services/issues.service";
export {
  applyIssueAutomation,
  createIssueFromGitHubCommit,
  findTeamIssuesByNumbers,
} from "./services/issues.automation.service";

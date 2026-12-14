// Generated from monitoring-subscription.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "MonitoringSubscription.RealtimeMetricsSubscriptionConfig.RealtimeMetricsSubscriptionStatus":
    ["Enabled", "Disabled"],
} as const;

/** The values of `MonitoringSubscription.RealtimeMetricsSubscriptionConfig.RealtimeMetricsSubscriptionStatus`. */
export type MonitoringSubscriptionRealtimeMetricsSubscriptionConfigRealtimeMetricsSubscriptionStatus =
  (typeof values)["MonitoringSubscription.RealtimeMetricsSubscriptionConfig.RealtimeMetricsSubscriptionStatus"][number];

/** The CloudFront monitoring subscription, with the fields of all of its calls. */
export type MonitoringSubscription = {
  DistributionId: string;
  MonitoringSubscription?: {
    RealtimeMetricsSubscriptionConfig?: {
      RealtimeMetricsSubscriptionStatus?: MonitoringSubscriptionRealtimeMetricsSubscriptionConfigRealtimeMetricsSubscriptionStatus;
    };
  };
};

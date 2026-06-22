package com.ecovision.domain.carbon;

public record CarbonBenchmarkResponse(
        double campusAverageKg,
        double nationalAverageKg,
        double bestInClassKg,
        String yourPercentile
) {}

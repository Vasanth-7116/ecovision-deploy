package com.ecovision.domain.user;

import lombok.Data;

@Data
public class UserSettingsDto {
    private Boolean pushAlerts;
    private Boolean weeklyDigest;
    private Boolean darkMode;
    private Boolean autoIndex;
    private String measurementUnit;
}

package com.ecovision.domain.report;

import com.ecovision.domain.user.User;
import com.ecovision.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ReportService {

    private final ReportRepository reportRepository;

    @Transactional
    public Report initiateReportGeneration(ReportRequests.GenerateReportRequest request, User user) {
        String title = request.getTitle();
        if (title == null || title.isBlank()) {
            title = request.getType().name() + " Report";
        }

        Report report = Report.builder()
                .campus(user.getCampus())
                .generatedBy(user)
                .title(title)
                .type(request.getType())
                .dateFrom(request.getDateFrom())
                .dateTo(request.getDateTo())
                .status(Report.ReportStatus.PENDING)
                .build();

        Report saved = reportRepository.save(report);

        // Trigger async generation
        generateReportAsync(saved.getId());

        return saved;
    }

    @Async
    @Transactional
    public void generateReportAsync(UUID reportId) {
        log.info("Generating report: {}", reportId);
        try {
            Report report = reportRepository.findById(reportId).orElseThrow();
            report.setStatus(Report.ReportStatus.PROCESSING);
            reportRepository.saveAndFlush(report);

            // TODO: Integrate iText7 to generate actual PDF based on report.getType()
            // Simulating work
            Thread.sleep(3000); 

            report.setStatus(Report.ReportStatus.COMPLETED);
            report.setStorageUrl("https://dummy.url/report-" + reportId + ".pdf");
            reportRepository.save(report);
            log.info("Report generation completed: {}", reportId);

        } catch (Exception e) {
            log.error("Failed to generate report {}: {}", reportId, e.getMessage());
            reportRepository.findById(reportId).ifPresent(r -> {
                r.setStatus(Report.ReportStatus.FAILED);
                reportRepository.save(r);
            });
        }
    }

    public Page<Report> getCampusReports(UUID campusId, Pageable pageable) {
        return reportRepository.findByCampusIdOrderByCreatedAtDesc(campusId, pageable);
    }

    public Report getReport(UUID id, UUID campusId) {
        return reportRepository.findByIdAndCampusId(id, campusId)
                .orElseThrow(() -> new ResourceNotFoundException("Report", id.toString()));
    }
}

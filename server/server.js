const express = require("express");
const cors = require("cors");
const db = require("./database");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

/* =========================================
   HEALTH CHECK
========================================= */

app.get("/api/health", (req, res) => {
  res.json({
    status: "Kampala Fix Backend is running",
    database: "Connected",
  });
});

/* =========================================
   GET ALL REPORTS
========================================= */

app.get("/api/reports", (req, res) => {
  const sql = `
    SELECT *
    FROM reports
    ORDER BY createdAt DESC
  `;

  db.all(sql, [], (error, reports) => {
    if (error) {
      console.error("Failed to load reports:", error.message);

      return res.status(500).json({
        error: "Failed to load reports",
      });
    }

    res.json(reports);
  });
});

/* =========================================
   CREATE REPORT
========================================= */

app.post("/api/reports", (req, res) => {
  const { issue, location, division } = req.body;

  if (!issue || !location) {
    return res.status(400).json({
      error: "Issue and location are required",
    });
  }

  // Get the highest existing ticket number
  db.get(
    `
    SELECT id
    FROM reports
    ORDER BY CAST(SUBSTR(id, 5) AS INTEGER) DESC
    LIMIT 1
    `,
    [],
    (error, lastReport) => {
      if (error) {
        console.error("Failed to generate ticket:", error.message);

        return res.status(500).json({
          error: "Failed to generate ticket number",
        });
      }

      let nextNumber = 1001;

      if (lastReport) {
        const lastNumber = Number(
          lastReport.id.replace("KLA-", "")
        );

        if (!Number.isNaN(lastNumber)) {
          nextNumber = lastNumber + 1;
        }
      }

      const newReport = {
        id: `KLA-${nextNumber}`,
        issue,
        location,
        division: division || "Central",
        status: "Pending",
        officerId: null,
        createdAt: new Date().toISOString(),
      };

      const insertSql = `
        INSERT INTO reports (
          id,
          issue,
          location,
          division,
          status,
          officerId,
          createdAt
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `;

      db.run(
        insertSql,
        [
          newReport.id,
          newReport.issue,
          newReport.location,
          newReport.division,
          newReport.status,
          newReport.officerId,
          newReport.createdAt,
        ],
        function (error) {
          if (error) {
            console.error(
              "Failed to create report:",
              error.message
            );

            return res.status(500).json({
              error: "Failed to create report",
            });
          }

          res.status(201).json(newReport);
        }
      );
    }
  );
});

/* =========================================
   UPDATE REPORT STATUS
========================================= */

app.patch("/api/reports/:id/status", (req, res) => {
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({
      error: "Status is required",
    });
  }

  const updateSql = `
    UPDATE reports
    SET status = ?
    WHERE id = ?
  `;

  db.run(updateSql, [status, req.params.id], function (error) {
    if (error) {
      console.error(
        "Failed to update report:",
        error.message
      );

      return res.status(500).json({
        error: "Failed to update report",
      });
    }

    if (this.changes === 0) {
      return res.status(404).json({
        error: "Report not found",
      });
    }

    db.get(
      "SELECT * FROM reports WHERE id = ?",
      [req.params.id],
      (error, updatedReport) => {
        if (error) {
          return res.status(500).json({
            error: "Failed to retrieve updated report",
          });
        }

        res.json(updatedReport);
      }
    );
  });
});
/* =========================================
   GET ALL OFFICERS
========================================= */

app.get("/api/officers", (req, res) => {
  db.all(
    "SELECT * FROM officers ORDER BY name ASC",
    [],
    (error, officers) => {
      if (error) {
        console.error(
          "Failed to load officers:",
          error.message
        );

        return res.status(500).json({
          error: "Failed to load officers",
        });
      }

      res.json(officers);
    }
  );
});


/* =========================================
   ASSIGN OFFICER TO REPORT
========================================= */

app.patch("/api/reports/:id/assign", (req, res) => {
  const { officerId } = req.body;

  if (!officerId) {
    return res.status(400).json({
      error: "Officer ID is required",
    });
  }

  db.get(
    "SELECT * FROM officers WHERE id = ?",
    [officerId],
    (error, officer) => {
      if (error || !officer) {
        return res.status(404).json({
          error: "Officer not found",
        });
      }

      db.run(
        `
        UPDATE reports
        SET officerId = ?, status = 'In Progress'
        WHERE id = ?
        `,
        [officerId, req.params.id],
        function (error) {
          if (error) {
            return res.status(500).json({
              error: "Failed to assign officer",
            });
          }

          if (this.changes === 0) {
            return res.status(404).json({
              error: "Report not found",
            });
          }

          db.run(
            `
            UPDATE officers
            SET status = 'Assigned'
            WHERE id = ?
            `,
            [officerId]
          );

          db.get(
            "SELECT * FROM reports WHERE id = ?",
            [req.params.id],
            (error, updatedReport) => {
              if (error) {
                return res.status(500).json({
                  error: "Failed to retrieve updated report",
                });
              }

              res.json({
                report: updatedReport,
                officer,
              });
            }
          );
        }
      );
    }
  );
});

/* =========================================
   START SERVER
========================================= */

app.listen(PORT, () => {
  console.log("");
  console.log("🏙️ Kampala Fix Backend is running!");
  console.log(`🚀 http://localhost:${PORT}`);
  console.log("");
});
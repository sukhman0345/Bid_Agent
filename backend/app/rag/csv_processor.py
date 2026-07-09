import csv
import io
from typing import List, Dict, Any
from fastapi import HTTPException, status

# Required columns in the uploaded CSV
REQUIRED_COLUMNS = [
    "project_title",
    "tech_stack",
    "problem_statement",
    "solution_summary",
    "outcome",
]

# Optional columns
OPTIONAL_COLUMNS = [
    "client_industry",
    "project_url",
]


def parse_and_validate_csv(content_bytes: bytes) -> List[Dict[str, Any]]:
    """
    Parse and validate the uploaded CSV.

    Returns:
        List of validated project dictionaries.
    """

    try:
        text_content = content_bytes.decode("utf-8")
    except UnicodeDecodeError:
        try:
            text_content = content_bytes.decode("latin-1")
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Could not decode CSV file: {str(e)}"
            )

    csv_file = io.StringIO(text_content.strip())

    reader = csv.reader(csv_file)

    try:
        headers = next(reader)
    except StopIteration:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded CSV file is empty."
        )

    # Normalize headers
    cleaned_headers = [header.strip().lower() for header in headers]

    # Check required columns
    missing_columns = [
        column
        for column in REQUIRED_COLUMNS
        if column not in cleaned_headers
    ]

    if missing_columns:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"CSV validation failed. Missing required columns: "
                f"{', '.join(missing_columns)}"
            ),
        )

    # Reset reader
    csv_file.seek(0)

    dict_reader = csv.DictReader(csv_file)
    dict_reader.fieldnames = [
        field.strip().lower() for field in dict_reader.fieldnames
    ]

    validated_projects = []

    row_number = 1

    for row in dict_reader:

        row_number += 1

        if not any(row.values()):
            continue

        project_title = row.get("project_title", "").strip()
        tech_stack = row.get("tech_stack", "").strip()
        problem_statement = row.get("problem_statement", "").strip()
        solution_summary = row.get("solution_summary", "").strip()
        outcome = row.get("outcome", "").strip()

        errors = []

        if not project_title:
            errors.append("project_title")

        if not tech_stack:
            errors.append("tech_stack")

        if not problem_statement:
            errors.append("problem_statement")

        if not solution_summary:
            errors.append("solution_summary")

        if not outcome:
            errors.append("outcome")

        if errors:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"CSV validation failed at row {row_number}. "
                    f"Missing values for: {', '.join(errors)}"
                ),
            )

        project = {
            "project_title": project_title,
            "tech_stack": tech_stack,
            "problem_statement": problem_statement,
            "solution_summary": solution_summary,
            "outcome": outcome,
            "client_industry": row.get("client_industry", "").strip() or None,
            "project_url": row.get("project_url", "").strip() or None,
        }

        validated_projects.append(project)

    if not validated_projects:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The CSV contains no valid project rows."
        )

    return validated_projects
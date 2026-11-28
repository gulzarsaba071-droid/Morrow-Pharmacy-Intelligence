# Morrow Pharmacy Intelligence – Software Design

## 1. Project Overview

Morrow Pharmacy Intelligence is an Intelligent Pharmacy Inventory and Stock Prediction System designed to help pharmacies manage medicine records, stock batches, purchases, sales, suppliers, expiry risks, and inventory forecasting.

The purpose of this design phase is to establish a professional and user-friendly interface before implementation.

## 2. UI/UX Design Screens

The following screen designs are included in this folder:

1. Dashboard
2. Login
3. Medicines Management
4. Stock Batches
5. Purchases
6. Sales and Returns
7. Suppliers
8. Stock Prediction
9. Expiry Risk
10. Reports
11. Team Audit

All screen designs are provided in SVG format.

## 3. Style Guide

The project includes a separate Style Guide file:

**File:** `Morrow_Style_Guide.svg`

It documents the visual design system, including:

- Color palette
- Typography
- UI components
- Buttons
- Form inputs
- Navigation elements

## 4. Design Files Structure

```text
01-Design/
│
├── 01_Dashboard.svg
├── 02_Login.svg
├── 03_Medicines.svg
├── 04_Stock_Batches.svg
├── 05_Purchases.svg
├── 06_Sales_Returns.svg
├── 07_Suppliers.svg
├── 08_Stock_Prediction.svg
├── 09_Expiry_Risk.svg
├── 10_Reports.svg
├── 11_Team_Audit.svg
├── Morrow_Style_Guide.svg
└── README.md
```

## 5. Design Objectives

- Provide a clean and professional pharmacy management interface.
- Maintain consistency across all application screens.
- Ensure easy navigation and usability.
- Support responsive layouts for different screen sizes.
- Establish reusable visual components.

## 6. Live Application

The implemented application is available at:

[ Morrow Pharmacy Intelligence – Live Website](https://gulzarsaba071-droid.github.io/Morrow-Pharmacy-Intelligence/02-Implementation/)

## 7. Design Phase

This folder contains the project's UI screen designs and Style Guide. Architecture justification, UML sequence diagrams, and interactive prototype should be maintained as separate design deliverables where applicable.
### System Architecture

Morrow Pharmacy Intelligence follows a three-tier client-side architecture consisting of the Presentation Layer, Logic Layer, and Data Layer. The Presentation Layer is developed using HTML and CSS to provide a user-friendly and responsive interface. The Logic Layer uses JavaScript to handle application functionality, including authentication, inventory management, stock prediction, expiry alerts, and report generation. The Data Layer uses browser LocalStorage and JSON-based data handling to store and retrieve application information. These layers work together to provide an organized, modular, and responsive pharmacy inventory management system.

import {
  fireEvent,
  render,
  screen,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import "@testing-library/jest-dom/extend-expect";
import { rest } from "msw";
import { setupServer } from "msw/node";
import App from "./App";

const imagingCase = {
  _id: "case-1",
  examName: "Chest X-ray",
  caseId: "XR-2026-1001",
  studyDate: "2026-06-21T09:15:00Z",
  modality: "XR",
  priority: "Urgent",
  status: "Waiting",
  site: "Main Hospital",
  note: "Cough and fever",
  image: "/images/chest.png",
};

const apiEndpoint = "http://localhost:3001/api/cases";
const server = setupServer(
  rest.get(apiEndpoint, (req, res, ctx) => res(ctx.json([imagingCase]))),
  rest.post(apiEndpoint, (req, res, ctx) =>
    res(ctx.status(201), ctx.json({ ...imagingCase, ...req.body, _id: "case-2" }))
  ),
  rest.delete(`${apiEndpoint}/${imagingCase._id}`, (req, res, ctx) =>
    res(ctx.status(204))
  )
);

beforeAll(() => {
  server.listen();
  Object.defineProperty(window.URL, "createObjectURL", {
    configurable: true,
    value: jest.fn(() => "blob:scan-preview"),
  });
  Object.defineProperty(window.URL, "revokeObjectURL", {
    configurable: true,
    value: jest.fn(),
  });
});
afterAll(() => server.close());
afterEach(() => server.resetHandlers());

test("renders the ScanFlow worklist", async () => {
  render(<App />);
  expect(screen.getByText("ScanFlow")).toBeInTheDocument();
  expect(await screen.findByText("Chest X-ray")).toBeInTheDocument();
});

test("adds a new imaging case", async () => {
  render(<App />);
  await screen.findByText("Chest X-ray");
  const examInput = screen.getByLabelText("Exam name");
  fireEvent.change(examInput, { target: { value: "New CT" } });
  fireEvent.change(screen.getByLabelText("Modality"), {
    target: { value: "CT" },
  });
  fireEvent.change(screen.getByLabelText("Priority"), {
    target: { value: "Urgent" },
  });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "Waiting" },
  });
  fireEvent.change(screen.getByLabelText("Site"), {
    target: { value: "Demo Clinic" },
  });
  fireEvent.change(screen.getByLabelText("Short note"), {
    target: { value: "Fictional demo note" },
  });
  fireEvent.change(screen.getByLabelText("Imaging case image"), {
    target: { files: [new File(["scan"], "demo.png", { type: "image/png" })] },
  });

  expect(screen.getByAltText("New case preview")).toBeInTheDocument();
  fireEvent.click(screen.getByText("Save case"));
  expect(await screen.findByText("New CT")).toBeInTheDocument();
  await waitForElementToBeRemoved(() => screen.queryByText("Creating..."));
  expect(examInput).toHaveValue("");
});

test("deletes an imaging case", async () => {
  render(<App />);
  await screen.findByText("Chest X-ray");
  fireEvent.click(screen.getByLabelText("Delete Chest X-ray"));
  expect(screen.queryByText("Chest X-ray")).not.toBeInTheDocument();
});

test("restores the case and shows an error if delete fails", async () => {
  server.use(
    rest.delete(`${apiEndpoint}/${imagingCase._id}`, (req, res, ctx) =>
      res(ctx.status(500))
    )
  );

  render(<App />);
  await screen.findByText("Chest X-ray");
  fireEvent.click(screen.getByLabelText("Delete Chest X-ray"));
  expect(screen.queryByText("Chest X-ray")).not.toBeInTheDocument();

  expect(await screen.findByText("Chest X-ray")).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Could not delete the imaging case."
  );
});

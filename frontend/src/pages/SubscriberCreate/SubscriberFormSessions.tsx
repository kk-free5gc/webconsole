import {
  Button,
  Box,
  Card,
  Checkbox,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TextField,
  Switch,
} from "@mui/material";
import { useSubscriptionForm } from "../../hooks/subscription-form";
import { toHex } from "../../lib/utils";
import FormChargingConfig from "./FormCharingConfig";
import FormFlowRule from "./FormFlowRule";
import FormUpSecurity from "./FormUpSecurity";
import axios from "../../axios";
import { Controller, useFieldArray } from "react-hook-form";
import { defaultDnnConfig, defaultSnssaiConfiguration } from "../../lib/dtos/subscription";
import { useState } from "react";

interface VerifyScope {
  supi: string;
  sd: string;
  sst: number;
  dnn: string;
  ipaddr: string;
}

interface VerifyResult {
  ipaddr: string;
  valid: boolean;
  cause: string;
}

const handleVerifyStaticIp = (sd: string, sst: number, dnn: string, ipaddr: string) => {
  const scope: VerifyScope = {
    supi: "",
    sd: sd,
    sst: sst,
    dnn: dnn,
    ipaddr: ipaddr,
  };
  axios.post("/api/verify-staticip", scope).then((res) => {
    const result = res.data as VerifyResult;
    console.log(result);
    if (result["valid"] === true) {
      alert("OK\n" + result.ipaddr);
    } else {
      alert("NO!\nCause: " + result["cause"]);
    }
  });
};

// WNC: one S-NSSAI row. Extracted into its own component so its dnnConfigurations can be
// managed by a nested useFieldArray — the DNN name is stored as a data field (`dnn`) and RHF
// paths index the array by position, so DNNs with '.'/'_' (e.g. "fast.t-mobile.com") no longer
// get split by react-hook-form's path parser.
function SessionRow({ snssaiIndex, onRemove }: { snssaiIndex: number; onRemove: () => void }) {
  const { register, validationErrors, watch, control, setFocus } = useSubscriptionForm();

  const {
    fields: dnnConfigurations,
    append: appendDnn,
    remove: removeDnn,
  } = useFieldArray({
    control,
    name: `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations`,
  });

  const [dnnName, setDnnName] = useState("");

  const sst = watch(`SnssaiConfigurations.${snssaiIndex}.sst`);
  const sd = watch(`SnssaiConfigurations.${snssaiIndex}.sd`);
  const sliceKey = toHex(sst) + sd;

  const onDnnAdd = () => {
    if (dnnName === undefined || dnnName === "") {
      return;
    }
    const newIndex = dnnConfigurations.length;
    appendDnn({ dnn: dnnName, ...defaultDnnConfig() });

    setTimeout(() => {
      /* IMPORTANT: setFocus after rerender */
      setFocus(`SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${newIndex}.sessionAmbr.uplink`);
    });

    setDnnName("");
  };

  return (
    <div id={sliceKey}>
      <Grid container spacing={2}>
        <Grid item xs={10}>
          <h3>S-NSSAI Configuragtion ({sliceKey})</h3>
        </Grid>
        <Grid item xs={2}>
          <Box display="flex" justifyContent="flex-end">
            <Button
              color="secondary"
              variant="contained"
              onClick={onRemove}
              sx={{ m: 2, backgroundColor: "red", "&:hover": { backgroundColor: "red" } }}
            >
              DELETE
            </Button>
          </Box>
        </Grid>
      </Grid>
      <Card variant="outlined">
        <Table>
          <TableBody id={"S-NSSAI Configuragtion" + sliceKey}>
            <TableRow>
              <TableCell style={{ width: "50%" }}>
                <TextField
                  {...register(`SnssaiConfigurations.${snssaiIndex}.sst`, {
                    valueAsNumber: true,
                    required: true,
                  })}
                  error={validationErrors.SnssaiConfigurations?.[snssaiIndex]?.sst !== undefined}
                  label="SST"
                  variant="outlined"
                  required
                  fullWidth
                  type="number"
                />
              </TableCell>
              <TableCell style={{ width: "50%" }}>
                <TextField
                  {...register(`SnssaiConfigurations.${snssaiIndex}.sd`, {
                    required: false,
                  })}
                  error={validationErrors.SnssaiConfigurations?.[snssaiIndex]?.sd !== undefined}
                  label="SD"
                  variant="outlined"
                  fullWidth
                />
              </TableCell>
            </TableRow>
          </TableBody>
          <TableBody id={sliceKey + "-Default S-NSSAI"}>
            <TableRow>
              <TableCell>Default S-NSSAI</TableCell>
              <TableCell align="right">
                <Controller
                  control={control}
                  name={`SnssaiConfigurations.${snssaiIndex}.isDefault`}
                  render={(props) => <Checkbox {...props.field} checked={props.field.value} />}
                />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <FormChargingConfig snssaiIndex={snssaiIndex} />

        {dnnConfigurations.map((dnnField, dnnIndex) => {
          const dnn = dnnField.dnn;
          return (
            <div key={dnnField.id} id={sliceKey + "-" + dnn}>
              <Box sx={{ m: 2 }}>
                <Grid container spacing={2}>
                  <Grid item xs={10}>
                    <h4>DNN Configurations</h4>
                  </Grid>
                  <Grid item xs={2}>
                    <Box display="flex" justifyContent="flex-end">
                      <Button
                        color="secondary"
                        variant="contained"
                        onClick={() => removeDnn(dnnIndex)}
                        sx={{
                          m: 2,
                          backgroundColor: "red",
                          "&:hover": { backgroundColor: "red" },
                        }}
                      >
                        DELETE
                      </Button>
                    </Box>
                  </Grid>
                </Grid>
                <Card variant="outlined" id={sliceKey + "-" + dnn + "-AddFlowRuleArea"}>
                  <Table>
                    <TableBody>
                      <TableRow>
                        <TableCell>
                          <b>{dnn}</b>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                    <TableBody id={sliceKey + "-" + dnn + "-AMBR&5QI"}>
                      <TableRow>
                        <TableCell>
                          <TextField
                            {...register(
                              `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.sessionAmbr.uplink`,
                              { required: true },
                            )}
                            label="Uplink AMBR"
                            variant="outlined"
                            required
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            {...register(
                              `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.sessionAmbr.downlink`,
                              { required: true },
                            )}
                            label="Downlink AMBR"
                            variant="outlined"
                            required
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            {...register(
                              `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.default5qi`,
                              { required: true, valueAsNumber: true },
                            )}
                            label="Default 5QI"
                            variant="outlined"
                            required
                            fullWidth
                            type="number"
                          />
                        </TableCell>
                        <TableCell>
                          {/* WNC: PDU session type -> subscriber's allowed session types */}
                          <FormControl variant="outlined" fullWidth required>
                            <InputLabel>PDU Session Type</InputLabel>
                            <Controller
                              control={control}
                              name={`SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.pduSessionType`}
                              rules={{ required: true }}
                              render={({ field }) => (
                                <Select
                                  {...field}
                                  label="PDU Session Type"
                                  variant="outlined"
                                  required
                                  fullWidth
                                >
                                  <MenuItem value="IPV4">IPv4</MenuItem>
                                  <MenuItem value="IPV6">IPv6</MenuItem>
                                  <MenuItem value="IPV4V6">IPv4v6</MenuItem>
                                </Select>
                              )}
                            />
                          </FormControl>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>

                  <Table>
                    <TableBody>
                      <TableRow>
                        <TableCell style={{ width: "10%" }}>
                          <Controller
                            control={control}
                            name={`SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.enableStaticIpv4Address`}
                            render={({ field }) => (
                              <Switch
                                checked={field.value}
                                onChange={(e) => field.onChange(e.target.checked)}
                              />
                            )}
                          />
                        </TableCell>

                        <TableCell style={{ width: "70%" }}>
                          <TextField
                            {...register(
                              `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.staticIpv4Address`,
                            )}
                            error={
                              validationErrors.SnssaiConfigurations?.[snssaiIndex]
                                ?.dnnConfigurations?.[dnnIndex]?.staticIpv4Address !== undefined
                            }
                            disabled={
                              !watch(
                                `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.enableStaticIpv4Address`,
                              )
                            }
                            label="IPv4 Address"
                            variant="outlined"
                            fullWidth
                          />
                        </TableCell>
                        <TableCell style={{ width: "20%" }}>
                          <Button
                            color="secondary"
                            variant="contained"
                            onClick={() =>
                              handleVerifyStaticIp(
                                sd,
                                sst,
                                dnn,
                                watch(
                                  `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.staticIpv4Address`,
                                ) ?? "",
                              )
                            }
                            sx={{
                              m: 2,
                              backgroundColor: "blue",
                              "&:hover": { backgroundColor: "#7496c2" },
                            }}
                            disabled={
                              !watch(
                                `SnssaiConfigurations.${snssaiIndex}.dnnConfigurations.${dnnIndex}.enableStaticIpv4Address`,
                              )
                            }
                          >
                            Verify
                          </Button>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>

                  <FormFlowRule
                    snssaiIndex={snssaiIndex}
                    dnnIndex={dnnIndex}
                    snssai={{ sst: sst, sd: sd }}
                  />

                  <FormUpSecurity sessionIndex={snssaiIndex} dnnIndex={dnnIndex} />
                </Card>
              </Box>
            </div>
          );
        })}
        <Grid container spacing={2}>
          <Grid item xs={10} id={sliceKey + "-AddDNNInputArea"}>
            <Box sx={{ m: 2 }}>
              <TextField
                label="Data Network Name"
                variant="outlined"
                fullWidth
                value={dnnName}
                onChange={(ev) => setDnnName(ev.target.value)}
              />
            </Box>
          </Grid>
          <Grid item xs={2} id={sliceKey + "-AddDNNButtonArea"}>
            <Box display="flex" justifyContent="flex-end">
              <Button color="secondary" variant="contained" onClick={onDnnAdd} sx={{ m: 3 }}>
                &nbsp;&nbsp;+DNN&nbsp;&nbsp;
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Card>
    </div>
  );
}

export default function SubscriberFormSessions() {
  const { control } = useSubscriptionForm();

  const {
    fields: snssaiConfigurations,
    append: appendSnssaiConfiguration,
    remove: removeSnssaiConfiguration,
  } = useFieldArray({
    control,
    name: "SnssaiConfigurations",
  });

  return (
    <>
      {snssaiConfigurations?.map((row, index) => (
        <SessionRow key={row.id} snssaiIndex={index} onRemove={() => removeSnssaiConfiguration(index)} />
      ))}

      <br />
      <Grid item xs={12}>
        <Button
          color="secondary"
          variant="contained"
          onClick={() => appendSnssaiConfiguration(defaultSnssaiConfiguration())}
          sx={{ m: 1 }}
        >
          +SNSSAI
        </Button>
      </Grid>
    </>
  );
}
